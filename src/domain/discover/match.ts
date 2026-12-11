import { plan } from '~/domain/cooking/planner';
import type { Product, ProductTag } from '~/domain/products/catalog';
import type { Ingredient, Recipe } from '~/domain/recipe/types';
import { normalizeName } from '~/domain/shopping/merge';

import type { Difficulty, SearchCuisine } from '~/domain/search/filters';

import {
  type DiscoverDishType,
  fitsDishType,
  fitsMood,
  fitsNegative,
  type Mood,
  type NegativeChip,
  type RecipeFacts,
} from './moods';

// C3 → C5 · «Не знаю, що хочу»: which recipes fit what is at home, the mood and the time, and
// what each one still lacks. No AI: products are compared by catalogue id (plan 3.2).

// C3 «Чого хочеться» · «Час»: «15 / 30 / 45 / 60+ хв»; 60 means no limit.
export const TIME_LIMITS = [15, 30, 45, 60] as const;
export type TimeLimit = (typeof TIME_LIMITS)[number];
export const DEFAULT_TIME_LIMIT: TimeLimit = 30;
export const NO_LIMIT: TimeLimit = 60;

// C5 · чип порцій: from 1 to 12, 2 by default.
export const MIN_DISCOVER_SERVINGS = 1;
export const MAX_DISCOVER_SERVINGS = 12;
export const DEFAULT_DISCOVER_SERVINGS = 2;

// C3 · «Завжди є вдома» before the person changes it (docs/03-screens.md: сіль, олія, борошно).
export const DEFAULT_PANTRY: readonly string[] = ['salt', 'sunflower-oil', 'flour'];

// C3 «Що є вдома» · «часті продукти зверху»: this many, the ones most recipes use.
export const FREQUENT_COUNT = 12;

export type DiscoverSort = 'match' | 'time';

// What one path of C3 asks for. Within a group any choice will do; the groups add up (the
// recipe passes each group that has a choice). An empty group asks nothing.
export interface DiscoverQuery {
  // «Що є вдома» or the photo; empty on «Чого хочеться».
  products: readonly string[];
  pantry: readonly string[];
  dishTypes: readonly DiscoverDishType[];
  moods: readonly Mood[];
  cuisines: readonly SearchCuisine[];
  difficulties: readonly Difficulty[];
  negative: readonly NegativeChip[];
  timeLimitMin: TimeLimit;
}

// The groups of «Чого хочеться», empty: what the products path asks of them.
export const NO_MOOD = {
  dishTypes: [],
  moods: [],
  cuisines: [],
  difficulties: [],
  timeLimitMin: NO_LIMIT,
} as const satisfies Partial<DiscoverQuery>;

const fitsAny = <T>(chosen: readonly T[], fits: (value: T) => boolean) =>
  chosen.length === 0 || chosen.some(fits);

export interface MissingItem {
  key: string;
  name: string;
}

export interface RecipeMatch {
  recipe: Recipe;
  totalSec: number;
  // Share of the required ingredients that are at home, 0 to 1.
  score: number;
  // How many of the ticked products (not the pantry) the recipe uses.
  usedCount: number;
  // «бракує: сметана, кріп», one entry per product.
  missing: MissingItem[];
  // Every ingredient behind `missing`, for «Додати в покупки».
  missingIngredientIds: string[];
}

type Catalogue = (productId: string) => Product | undefined;

const ingredientKey = (item: Ingredient) =>
  item.productId ? `p:${item.productId}` : `n:${normalizeName(item.name)}`;

const factsOf = (recipe: Recipe, catalogue: Catalogue): RecipeFacts => {
  const productTags = new Set<ProductTag>();
  recipe.ingredients.forEach(item => {
    if (!item.productId) return;
    catalogue(item.productId)?.tags.forEach(tag => productTags.add(tag));
  });
  return { recipe, totalSec: plan([recipe]).totalSec, productTags };
};

// An ingredient is at home when its product is, or, with no catalogue link, when its name is the
// name of a product at home in any language.
const atHome = (item: Ingredient, home: ReadonlySet<string>, homeNames: ReadonlySet<string>) =>
  item.productId ? home.has(item.productId) : homeNames.has(normalizeName(item.name));

export const matchRecipe = (
  recipe: Recipe,
  query: DiscoverQuery,
  catalogue: Catalogue,
): RecipeMatch | null => {
  const facts = factsOf(recipe, catalogue);
  if (query.timeLimitMin !== NO_LIMIT && facts.totalSec > query.timeLimitMin * 60) return null;
  if (!query.negative.every(chip => fitsNegative(chip, facts))) return null;
  if (!fitsAny(query.dishTypes, dishType => fitsDishType(dishType, facts))) return null;
  if (!fitsAny(query.moods, mood => fitsMood(mood, facts))) return null;
  if (!fitsAny(query.cuisines, cuisine => recipe.cuisine === cuisine)) return null;
  if (!fitsAny(query.difficulties, difficulty => recipe.difficulty === difficulty)) return null;

  const ticked = new Set(query.products);
  const home = new Set([...query.products, ...query.pantry]);
  const homeNames = new Set(
    [...home].flatMap(id => {
      const product = catalogue(id);
      return product ? Object.values(product.names).map(normalizeName) : [];
    }),
  );
  const required = recipe.ingredients.filter(item => !item.optional);
  const used = new Set(
    recipe.ingredients.flatMap(item =>
      item.productId && ticked.has(item.productId) ? [item.productId] : [],
    ),
  );
  if (ticked.size > 0 && used.size === 0) return null;

  const lacking = required.filter(item => !atHome(item, home, homeNames));
  const missing: MissingItem[] = [];
  lacking.forEach(item => {
    const key = ingredientKey(item);
    if (!missing.some(entry => entry.key === key)) missing.push({ key, name: item.name });
  });
  const requiredKeys = new Set(required.map(ingredientKey));
  const score = requiredKeys.size === 0 ? 1 : 1 - missing.length / requiredKeys.size;

  return {
    recipe,
    totalSec: facts.totalSec,
    score,
    usedCount: used.size,
    missing,
    missingIngredientIds: lacking.map(item => item.id),
  };
};

export const matchRecipes = (
  recipes: readonly Recipe[],
  query: DiscoverQuery,
  catalogue: Catalogue,
): RecipeMatch[] =>
  recipes.flatMap(recipe => {
    const match = matchRecipe(recipe, query, catalogue);
    return match ? [match] : [];
  });

const byMatch = (a: RecipeMatch, b: RecipeMatch) =>
  b.score - a.score || a.missing.length - b.missing.length || b.usedCount - a.usedCount;

// C5 «За збігом / За часом».
export const sortMatches = (matches: readonly RecipeMatch[], sort: DiscoverSort): RecipeMatch[] =>
  [...matches].sort(
    (a, b) =>
      (sort === 'match'
        ? byMatch(a, b) || a.totalSec - b.totalSec
        : a.totalSec - b.totalSec || byMatch(a, b)) || a.recipe.title.localeCompare(b.recipe.title),
  );

// C3 «Що є вдома» · «часті продукти зверху»: the catalogue products the most recipes use.
export const frequentProducts = (recipes: readonly Recipe[], count = FREQUENT_COUNT): string[] => {
  const uses = new Map<string, number>();
  recipes.forEach(recipe => {
    new Set(recipe.ingredients.flatMap(item => (item.productId ? [item.productId] : []))).forEach(
      id => uses.set(id, (uses.get(id) ?? 0) + 1),
    );
  });
  return [...uses.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, count)
    .map(([id]) => id);
};

export const clampDiscoverServings = (servings: number): number =>
  Math.min(MAX_DISCOVER_SERVINGS, Math.max(MIN_DISCOVER_SERVINGS, Math.round(servings)));
