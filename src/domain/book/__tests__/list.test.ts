import {
  addRecipes,
  coverOf,
  insertRecipe,
  isValidCollectionName,
  matchesQuery,
  removeRecipe,
  sortItems,
} from '~/domain/book/list';
import type { BookItem, Collection } from '~/domain/book/types';

const items: BookItem[] = [
  { id: 'a', title: 'Борщ', ingredientNames: ['Буряк', 'Капуста'], addedAt: 1 },
  { id: 'b', title: 'Абрикосовий пиріг', ingredientNames: ['Абрикоси'], addedAt: 3 },
  { id: 'c', title: 'Вареники', ingredientNames: ['Картопля'], addedAt: 2 },
];

const collection: Collection = { id: 'k', name: 'Свята', recipeIds: ['a', 'b'], createdAt: 1 };

describe('book search', () => {
  it('matches the title and the ingredients, ignoring case and spaces', () => {
    expect(items.filter(item => matchesQuery(item, ' борщ ')).map(item => item.id)).toEqual(['a']);
    expect(items.filter(item => matchesQuery(item, 'картоп')).map(item => item.id)).toEqual(['c']);
    expect(items.filter(item => matchesQuery(item, '')).length).toBe(3);
  });
});

describe('book sort', () => {
  it('sorts newest first, by title, and by how often it was cooked', () => {
    expect(sortItems(items, 'newest', {}, 'uk').map(item => item.id)).toEqual(['b', 'c', 'a']);
    expect(sortItems(items, 'title', {}, 'uk').map(item => item.id)).toEqual(['b', 'a', 'c']);
    expect(sortItems(items, 'cooked', { a: 4, c: 4 }, 'uk').map(item => item.id)).toEqual([
      'c',
      'a',
      'b',
    ]);
  });
});

describe('collections', () => {
  it('adds new recipes once, at the end', () => {
    expect(addRecipes(collection, ['b', 'c', 'c']).recipeIds).toEqual(['a', 'b', 'c']);
  });

  it('removes a recipe with a cover taken from it, and puts it back where it was', () => {
    const covered = { ...collection, cover: { kind: 'recipe' as const, recipeId: 'a' } };
    const removed = removeRecipe(covered, 'a');
    expect(removed.recipeIds).toEqual(['b']);
    expect(removed.cover).toBeUndefined();
    expect(insertRecipe(removed, 'a', 0).recipeIds).toEqual(['a', 'b']);
  });

  it('shows the chosen cover, otherwise the first recipe still in the book', () => {
    expect(coverOf(collection, new Set(['b']))).toEqual({ kind: 'recipe', recipeId: 'b' });
    expect(coverOf({ ...collection, cover: { kind: 'photo', uri: 'f' } }, new Set())).toEqual({
      kind: 'photo',
      uri: 'f',
    });
    expect(coverOf(collection, new Set())).toBeUndefined();
  });

  it('accepts a name of 1 to 40 characters', () => {
    expect(isValidCollectionName('  ', 40)).toBe(false);
    expect(isValidCollectionName('Свята', 40)).toBe(true);
    expect(isValidCollectionName('x'.repeat(41), 40)).toBe(false);
  });
});
