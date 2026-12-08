import type { Recipe } from '~/domain/recipe/types';

import type { BookItem, BookSection, BookSort, Collection, CollectionCover } from './types';

// H1: which section an own recipe belongs to. A copy «за рецептом …» is rewritten; the rest of
// what I wrote is mine. Saved recipes and drafts come from their own stores.
export const ownSection = (recipe: Recipe): Extract<BookSection, 'mine' | 'rewritten'> =>
  recipe.source.type === 'fork' ? 'rewritten' : 'mine';

// H1: whether an item of `itemSection` is listed under the chosen section. «Усі» holds the whole
// book but drafts.
export const isInSection = (itemSection: BookSection, chosen: BookSection): boolean =>
  chosen === 'all' ? itemSection !== 'drafts' : itemSection === chosen;

const normalize = (text: string) => text.trim().toLocaleLowerCase();

// H1 «Поле пошуку»: by title and ingredients, on the device.
export const matchesQuery = (item: BookItem, query: string): boolean => {
  const needle = normalize(query);
  if (!needle) return true;
  return (
    normalize(item.title).includes(needle) ||
    item.ingredientNames.some(name => normalize(name).includes(needle))
  );
};

// H1 «Сортування». «Часто готую» counts finished cookings; ties keep the newest first.
export const sortItems = <TItem extends BookItem>(
  items: readonly TItem[],
  sort: BookSort,
  cookedCounts: Readonly<Record<string, number>>,
  locale: string,
): TItem[] => {
  const newest = (a: TItem, b: TItem) => b.addedAt - a.addedAt;
  const sorted = [...items];
  if (sort === 'title') {
    const collator = new Intl.Collator(locale, { sensitivity: 'base' });
    return sorted.sort((a, b) => collator.compare(a.title, b.title) || newest(a, b));
  }
  if (sort === 'cooked') {
    return sorted.sort(
      (a, b) => (cookedCounts[b.id] ?? 0) - (cookedCounts[a.id] ?? 0) || newest(a, b),
    );
  }
  return sorted.sort(newest);
};

export const recipeItem = (recipe: Recipe, addedAt: number): BookItem => ({
  id: recipe.id,
  title: recipe.title,
  ingredientNames: recipe.ingredients.map(item => item.name),
  addedAt,
});

// Collections ------------------------------------------------------------------------------------

export const addRecipes = (collection: Collection, recipeIds: readonly string[]): Collection => ({
  ...collection,
  recipeIds: [
    ...collection.recipeIds,
    ...recipeIds.filter(
      (id, index) => !collection.recipeIds.includes(id) && recipeIds.indexOf(id) === index,
    ),
  ],
});

// H2 «Свайп ліворуч»: the recipe leaves the collection and stays in the book. A cover taken from
// it goes too.
export const removeRecipe = (collection: Collection, recipeId: string): Collection => ({
  ...collection,
  recipeIds: collection.recipeIds.filter(id => id !== recipeId),
  cover:
    collection.cover?.kind === 'recipe' && collection.cover.recipeId === recipeId
      ? undefined
      : collection.cover,
});

// Put back where it was, for «Скасувати» after a removal.
export const insertRecipe = (
  collection: Collection,
  recipeId: string,
  index: number,
): Collection => {
  if (collection.recipeIds.includes(recipeId)) return collection;
  const recipeIds = [...collection.recipeIds];
  recipeIds.splice(Math.min(Math.max(index, 0), recipeIds.length), 0, recipeId);
  return { ...collection, recipeIds };
};

// Recipes that are no longer in the book drop out of every collection.
export const visibleRecipeIds = (collection: Collection, inBook: ReadonlySet<string>): string[] =>
  collection.recipeIds.filter(id => inBook.has(id));

// What the collection shows as its cover: the chosen one, otherwise its first recipe.
export const coverOf = (
  collection: Collection,
  inBook: ReadonlySet<string>,
): CollectionCover | undefined => {
  if (collection.cover?.kind === 'photo') return collection.cover;
  if (collection.cover?.kind === 'recipe' && inBook.has(collection.cover.recipeId)) {
    return collection.cover;
  }
  const first = visibleRecipeIds(collection, inBook)[0];
  return first ? { kind: 'recipe', recipeId: first } : undefined;
};

export const isValidCollectionName = (name: string, maxLength: number): boolean => {
  const trimmed = name.trim();
  return trimmed.length > 0 && trimmed.length <= maxLength;
};
