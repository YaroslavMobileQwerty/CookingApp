import { plan } from '~/domain/cooking/planner';
import { fitsNegative } from '~/domain/discover/moods';
import { type Product, type ProductTag, productWords } from '~/domain/products/catalog';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';
import { normalizeName } from '~/domain/shopping/merge';

import type { SearchFilters } from './filters';

// C1 on the device: «Моя книга», which works offline, and the stand-in for the server search in a
// build without Supabase. The rules are the server's (`search_recipes`): a title, an ingredient or
// a product name in the reader's language matches; title matches come first.

type Catalogue = (productId: string) => Product | undefined;

const contains = (text: string, needle: string) => normalizeName(text).includes(needle);

const titleMatches = (recipe: Recipe, needle: string) => contains(recipe.title, needle);

const ingredientMatches = (
  recipe: Recipe,
  needle: string,
  catalogue: Catalogue,
  locale: RecipeLocale,
) =>
  recipe.ingredients.some(item => {
    if (contains(item.name, needle)) return true;
    const product = item.productId ? catalogue(item.productId) : undefined;
    return product ? contains(product.names[locale], needle) : false;
  });

export const fitsFilters = (
  recipe: Recipe,
  filters: SearchFilters,
  catalogue: Catalogue,
): boolean => {
  if (filters.maxMin !== null && plan([recipe]).totalSec > filters.maxMin * 60) return false;
  if (filters.difficulty !== null && recipe.difficulty !== filters.difficulty) return false;
  if (filters.servings !== null && recipe.servings !== filters.servings) return false;
  if (filters.cuisines.length > 0 && !filters.cuisines.some(item => item === recipe.cuisine)) {
    return false;
  }
  if (filters.dishTypes.length > 0 && !filters.dishTypes.some(tag => recipe.tags.includes(tag))) {
    return false;
  }
  if (!filters.diets.every(tag => recipe.tags.includes(tag))) return false;
  if (
    filters.equipment.length > 0 &&
    !recipe.tracks.some(track => (filters.equipment as readonly string[]).includes(track.kind))
  ) {
    return false;
  }
  const required = recipe.ingredients.filter(item => !item.optional);
  if (required.some(item => item.productId && filters.withoutProducts.includes(item.productId))) {
    return false;
  }
  if (filters.without.length === 0) return true;
  const productTags = new Set<ProductTag>();
  required.forEach(item => {
    if (item.productId) catalogue(item.productId)?.tags.forEach(tag => productTags.add(tag));
  });
  const facts = { recipe, totalSec: plan([recipe]).totalSec, productTags };
  return filters.without.every(chip => fitsNegative(chip, facts));
};

export const searchOnDevice = (
  recipes: readonly Recipe[],
  query: string,
  filters: SearchFilters,
  catalogue: Catalogue,
  locale: RecipeLocale,
): Recipe[] => {
  const needle = normalizeName(query);
  const found = recipes.filter(
    recipe =>
      (needle === '' ||
        titleMatches(recipe, needle) ||
        ingredientMatches(recipe, needle, catalogue, locale)) &&
      fitsFilters(recipe, filters, catalogue),
  );
  if (needle === '') return found;
  return [
    ...found.filter(recipe => titleMatches(recipe, needle)),
    ...found.filter(recipe => !titleMatches(recipe, needle)),
  ];
};

// C1 «Введення»: up to five recipe titles and product names that contain what is typed.
export const SUGGESTION_LIMIT = 5;
export const SUGGEST_MIN_LENGTH = 2;

// Where the typed text starts in the product's name or a synonym; -1 when nowhere.
const matchAt = (product: Product, needle: string, locale: RecipeLocale): number => {
  const found = productWords(product, locale)
    .map(word => normalizeName(word).indexOf(needle))
    .filter(index => index >= 0);
  return found.length > 0 ? Math.min(...found) : -1;
};

// C2 «Поле „без чого ще“», E3 and G1 suggestions pick a product; C1 shows only its name. A
// synonym matches too («картопля» finds «Картопля», «бульба» finds it as well).
export const matchProducts = (
  products: readonly Product[],
  typed: string,
  locale: RecipeLocale,
): Product[] => {
  const needle = normalizeName(typed);
  if (needle.length < SUGGEST_MIN_LENGTH) return [];
  return products
    .map(product => ({ product, at: matchAt(product, needle, locale) }))
    .filter(entry => entry.at >= 0)
    .sort((a, b) => a.at - b.at)
    .slice(0, SUGGESTION_LIMIT)
    .map(entry => entry.product);
};

// G1 «Готово» without a tap on a suggestion: the product whose name or synonym is exactly what
// was typed.
export const findProductByName = (
  products: readonly Product[],
  typed: string,
  locale: RecipeLocale,
): Product | undefined => {
  const needle = normalizeName(typed);
  if (!needle) return undefined;
  return products.find(product =>
    productWords(product, locale).some(word => normalizeName(word) === needle),
  );
};

export const productSuggestions = (
  products: readonly Product[],
  typed: string,
  locale: RecipeLocale,
): string[] => matchProducts(products, typed, locale).map(product => product.names[locale]);

// G1 «Поле „Продукт“»: where the typed text sits in a suggestion's name, set in bold blue there;
// null when the product matched through a synonym only.
export const matchRange = (name: string, typed: string): readonly [number, number] | null => {
  const needle = typed.trim().toLocaleLowerCase();
  if (!needle) return null;
  const start = name.toLocaleLowerCase().indexOf(needle);
  return start < 0 ? null : [start, start + needle.length];
};
