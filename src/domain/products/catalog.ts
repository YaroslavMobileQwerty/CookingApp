import type { RecipeLocale } from '~/domain/recipe/types';
import { DEFAULT_DEPARTMENT, type DepartmentId, isDepartment } from '~/domain/shopping/departments';
import { isUnit, type Unit } from '~/domain/units/types';

// The products catalogue (docs/02-architecture.md, `products` and `product_names`): one product,
// a name per language, its shop department, what it is made of and the unit it is usually
// measured in. The tags are what C3 filters by: «без м'яса», a diet or an allergy from A3.

export const PRODUCT_TAGS = [
  'meat',
  'pork',
  'fish',
  'seafood',
  'dairy',
  'egg',
  'gluten',
  'nuts',
  'peanuts',
  'mushroom',
  'olive',
  'liver',
  'cilantro',
  'honey',
] as const;
export type ProductTag = (typeof PRODUCT_TAGS)[number];

export interface Product {
  id: string;
  department: DepartmentId;
  tags: ProductTag[];
  names: Record<RecipeLocale, string>;
  // Other words people type for the same product (`product_names.aliases`), for matching only.
  aliases?: Partial<Record<RecipeLocale, string[]>>;
  // The unit a tap on the product's suggestion in E3 puts in (`products.default_unit`, Т80).
  defaultUnit?: Unit;
}

const LOCALES: readonly RecipeLocale[] = ['uk', 'en', 'de', 'pt'];
const ID_PATTERN = /^[a-z0-9][a-z0-9_-]*$/;

const isTag = (value: unknown): value is ProductTag =>
  typeof value === 'string' && (PRODUCT_TAGS as readonly string[]).includes(value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// One catalogue row as it comes from storage or the bundled file; null when it is malformed.
export const parseProduct = (input: unknown): Product | null => {
  if (!isRecord(input)) return null;
  const { id, department, tags, names, aliases, defaultUnit } = input;
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) return null;
  if (!isDepartment(department)) return null;
  if (!Array.isArray(tags) || !tags.every(isTag)) return null;
  if (defaultUnit !== undefined && !isUnit(defaultUnit)) return null;
  if (!isRecord(names)) return null;
  const parsed: Partial<Record<RecipeLocale, string>> = {};
  for (const locale of LOCALES) {
    const name = names[locale];
    if (typeof name !== 'string' || !name.trim()) return null;
    parsed[locale] = name.trim();
  }
  const product: Product = {
    id,
    department,
    tags,
    names: parsed as Record<RecipeLocale, string>,
    ...(defaultUnit !== undefined ? { defaultUnit } : {}),
  };
  if (aliases === undefined) return product;
  if (!isRecord(aliases)) return null;
  const words: Partial<Record<RecipeLocale, string[]>> = {};
  for (const locale of LOCALES) {
    const list = aliases[locale];
    if (list === undefined) continue;
    if (!Array.isArray(list) || !list.every(word => typeof word === 'string')) return null;
    words[locale] = list;
  }
  return { ...product, aliases: words };
};

export const productName = (product: Product, locale: RecipeLocale): string =>
  product.names[locale];

// The name and the synonyms in one language.
export const productWords = (product: Product, locale: RecipeLocale): string[] => [
  product.names[locale],
  ...(product.aliases?.[locale] ?? []),
];

// One product as the server keeps it: `products` with its `product_names`.
export interface CatalogRow {
  id: string;
  department: string;
  tags: readonly string[];
  defaultUnit: string | null;
  names: readonly { locale: string; name: string; aliases: readonly string[] }[];
}

const isLocale = (value: string): value is RecipeLocale =>
  (LOCALES as readonly string[]).includes(value);

// A server row on the device. The catalogue is filled by the recipe-base pipeline, so it is read
// leniently: a department the app does not know is «Інше», a tag it does not know is left out,
// a unit it does not know (or none) leaves the product without a default unit, and a language
// without a name borrows the first name the product has (in `LOCALES` order).
// Null only when the id is malformed or there is no name at all.
export const productFromRow = (row: CatalogRow): Product | null => {
  if (!ID_PATTERN.test(row.id)) return null;
  const given: Partial<Record<RecipeLocale, string>> = {};
  const aliases: Partial<Record<RecipeLocale, string[]>> = {};
  for (const entry of row.names) {
    if (!isLocale(entry.locale) || !entry.name.trim()) continue;
    given[entry.locale] = entry.name.trim();
    const words = entry.aliases.map(word => word.trim()).filter(Boolean);
    if (words.length > 0) aliases[entry.locale] = words;
  }
  const fallback = LOCALES.map(locale => given[locale]).find(name => name !== undefined);
  if (fallback === undefined) return null;
  const names = Object.fromEntries(
    LOCALES.map(locale => [locale, given[locale] ?? fallback]),
  ) as Record<RecipeLocale, string>;
  return {
    id: row.id,
    department: isDepartment(row.department) ? row.department : DEFAULT_DEPARTMENT,
    tags: row.tags.filter(isTag),
    names,
    ...(isUnit(row.defaultUnit) ? { defaultUnit: row.defaultUnit } : {}),
    ...(Object.keys(aliases).length > 0 ? { aliases } : {}),
  };
};

// What the device compares to decide whether its copy of the catalogue is stale: how many
// products there are and when the newest change was (a name change touches its product).
export const catalogVersion = (count: number, latestUpdatedAt: string | null): string =>
  `${count}:${latestUpdatedAt ?? ''}`;
