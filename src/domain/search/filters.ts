import { chipCode, type NegativeChip, productTagsOf } from '~/domain/discover/moods';
import type { Product } from '~/domain/products/catalog';
import {
  CUISINE_OPTIONS,
  type CuisineOption,
  DIET_OPTIONS,
  type DietOption,
} from '~/domain/tastes/options';

// C1 · C2 «Фільтри» (docs/06-interactions/C-search.md). The groups are the ones C2 names; the
// values reuse the codes the app already has (A3 cuisines and diets, recipe tags, track kinds),
// and the words live in i18n. Which values each group offers is provisional (Т67).

// «до 15 / до 20 / до 30 / до 60 хв / будь-який»: null is «будь-який». 20 is the C1 quick
// category «за 20 хвилин».
export const SEARCH_TIMES = [15, 20, 30, 60] as const;

// «Порції»: «на 1 / на 2 / на 4 / на 6», one or none; 2 is the C1 quick category «на двох».
export const SEARCH_SERVINGS = [1, 2, 4, 6] as const;

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

// C2 shows only the A3 cuisines and diets the public recipes have (decision 11.12.2026: no chip
// that can only find nothing). Checked against the base on 11.12.2026: no Ukrainian or Georgian
// recipe, none tagged pescatarian, halal or kosher.
const EMPTY_IN_BASE: readonly string[] = [
  'ukrainian',
  'georgian',
  'pescatarian',
  'halal',
  'kosher',
];
// The base's largest cuisines that A3 does not offer join C2 only (decision 11.12.2026).
export const EXTRA_SEARCH_CUISINES = ['german', 'american', 'brazilian'] as const;
export type SearchCuisine = CuisineOption | (typeof EXTRA_SEARCH_CUISINES)[number];
export const SEARCH_CUISINES: readonly SearchCuisine[] = [
  ...CUISINE_OPTIONS.filter(value => !EMPTY_IN_BASE.includes(value)),
  ...EXTRA_SEARCH_CUISINES,
];
export const SEARCH_DIETS = DIET_OPTIONS.filter(value => !EMPTY_IN_BASE.includes(value));

// «Тип страви»: recipe tags.
export const DISH_TYPES = [
  'breakfast',
  'lunch',
  'dinner',
  'soup',
  'salad',
  'side',
  'baking',
] as const;
export type DishType = (typeof DISH_TYPES)[number];

// «Обладнання»: the A3 appliances a recipe can have a track for.
export const SEARCH_EQUIPMENT = ['oven', 'multicooker', 'grill'] as const;
export type SearchEquipment = (typeof SEARCH_EQUIPMENT)[number];

export interface SearchFilters {
  maxMin: number | null;
  difficulty: Difficulty | null;
  // «Порції»: recipes written for exactly this many.
  servings: number | null;
  cuisines: SearchCuisine[];
  dishTypes: DishType[];
  diets: DietOption[];
  equipment: SearchEquipment[];
  // «без…»: the same chips as C3, those from A3 on from the start.
  without: NegativeChip[];
  // «без чого ще»: catalogue products.
  withoutProducts: string[];
}

export const emptyFilters = (without: readonly NegativeChip[] = []): SearchFilters => ({
  maxMin: null,
  difficulty: null,
  servings: null,
  cuisines: [],
  dishTypes: [],
  diets: [],
  equipment: [],
  without: [...without],
  withoutProducts: [],
});

// One active filter: a chip above the results, a «×», the `filter`/`value` of `filter_removed`.
export type FilterKey =
  | 'time'
  | 'difficulty'
  | 'servings'
  | 'cuisine'
  | 'dish_type'
  | 'diet'
  | 'equipment'
  | 'without'
  | 'without_product';

export interface ActiveFilter {
  filter: FilterKey;
  value: string;
}

export const activeFilters = (filters: SearchFilters): ActiveFilter[] => [
  ...(filters.maxMin === null ? [] : [{ filter: 'time' as const, value: String(filters.maxMin) }]),
  ...(filters.difficulty === null
    ? []
    : [{ filter: 'difficulty' as const, value: filters.difficulty }]),
  ...(filters.servings === null
    ? []
    : [{ filter: 'servings' as const, value: String(filters.servings) }]),
  ...filters.cuisines.map(value => ({ filter: 'cuisine' as const, value })),
  ...filters.dishTypes.map(value => ({ filter: 'dish_type' as const, value })),
  ...filters.diets.map(value => ({ filter: 'diet' as const, value })),
  ...filters.equipment.map(value => ({ filter: 'equipment' as const, value })),
  ...filters.without.map(value => ({ filter: 'without' as const, value })),
  ...filters.withoutProducts.map(value => ({ filter: 'without_product' as const, value })),
];

export const activeCount = (filters: SearchFilters): number => activeFilters(filters).length;

// `value` of `filter_removed`: a code, never words a person typed.
export const filterValueCode = ({ filter, value }: ActiveFilter): string =>
  filter === 'without' ? chipCode(value as NegativeChip) : value;

const without = <T>(list: readonly T[], value: T): T[] => list.filter(item => item !== value);

export const removeFilter = (
  filters: SearchFilters,
  { filter, value }: ActiveFilter,
): SearchFilters => {
  switch (filter) {
    case 'time':
      return { ...filters, maxMin: null };
    case 'difficulty':
      return { ...filters, difficulty: null };
    case 'servings':
      return { ...filters, servings: null };
    case 'cuisine':
      return { ...filters, cuisines: without(filters.cuisines, value as SearchCuisine) };
    case 'dish_type':
      return { ...filters, dishTypes: without(filters.dishTypes, value as DishType) };
    case 'diet':
      return { ...filters, diets: without(filters.diets, value as DietOption) };
    case 'equipment':
      return { ...filters, equipment: without(filters.equipment, value as SearchEquipment) };
    case 'without':
      return { ...filters, without: without(filters.without, value as NegativeChip) };
    case 'without_product':
      return { ...filters, withoutProducts: without(filters.withoutProducts, value) };
  }
};

// C2 «Скинути»: everything off except the «без…» chips from A3.
export const resetFilters = (fromTastes: readonly NegativeChip[]): SearchFilters =>
  emptyFilters(fromTastes);

export const toggleIn = <T>(list: readonly T[], value: T): T[] =>
  list.includes(value) ? without(list, value) : [...list, value];

// What the server's `search_recipes` takes (supabase/migrations/…_community_read.sql). The «без…»
// chips that ask about products become product ids through the catalogue on the device.
export interface ServerFilters {
  maxSec?: number;
  difficulty?: Difficulty;
  servings?: number;
  cuisines?: string[];
  dishTypes?: string[];
  diets?: string[];
  equipment?: string[];
  withoutProducts?: string[];
  withoutTags?: string[];
  withoutWords?: string[];
  noOven?: boolean;
}

const nonEmpty = <T>(list: readonly T[]): T[] | undefined =>
  list.length > 0 ? [...list] : undefined;

export const toServerFilters = (
  filters: SearchFilters,
  products: readonly Product[],
): ServerFilters => {
  const tags = new Set(filters.without.flatMap(productTagsOf));
  const tagged = products.filter(product => product.tags.some(tag => tags.has(tag)));
  const withoutProducts = [...new Set([...filters.withoutProducts, ...tagged.map(p => p.id)])];
  const entries: ServerFilters = {
    maxSec: filters.maxMin === null ? undefined : filters.maxMin * 60,
    difficulty: filters.difficulty ?? undefined,
    servings: filters.servings ?? undefined,
    cuisines: nonEmpty(filters.cuisines),
    dishTypes: nonEmpty(filters.dishTypes),
    diets: nonEmpty(filters.diets),
    equipment: nonEmpty(filters.equipment),
    withoutProducts: nonEmpty(withoutProducts),
    withoutTags: filters.without.includes('notSpicy') ? ['spicy'] : undefined,
    withoutWords: nonEmpty(
      filters.without.flatMap(chip => (chip.startsWith('custom:') ? [chip.slice(7)] : [])),
    ),
    noOven: filters.without.includes('noOven') ? true : undefined,
  };
  return Object.fromEntries(
    Object.entries(entries).filter(([, value]) => value !== undefined),
  ) as ServerFilters;
};

// `filters` of `filters_applied`: the groups in use, without what a person typed.
export const filterGroups = (filters: SearchFilters): FilterKey[] => [
  ...new Set(activeFilters(filters).map(item => item.filter)),
];
