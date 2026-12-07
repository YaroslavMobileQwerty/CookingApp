import type { Recipe } from '~/domain/recipe/types';
import { groupItems } from '~/domain/shopping/group';
import {
  addQuantities,
  addToList,
  type AddContext,
  itemsFromRecipe,
  previewAdd,
} from '~/domain/shopping/merge';
import { shoppingListText } from '~/domain/shopping/share';
import type { IncomingItem, ShoppingItem } from '~/domain/shopping/types';

let counter = 0;
const context: AddContext = {
  now: 1000,
  newId: () => `item-${(counter += 1)}`,
  departmentOf: item => (item.productId === 'onion' ? 'produce' : 'other'),
};

const recipe = (
  id: string,
  title: string,
  servings: number,
  ingredients: Recipe['ingredients'],
): Recipe => ({
  id,
  authorId: 'base',
  title,
  description: '',
  servings,
  tags: [],
  visibility: 'public',
  locale: 'uk',
  source: { type: 'manual' },
  ingredients,
  tracks: [{ id: 't1', kind: 'pot', label: 'Каструля' }],
  steps: [],
});

const BORSCHT = recipe('borscht', 'Борщ', 4, [
  { id: 'i1', productId: 'onion', name: 'Цибуля', amount: 2, unit: 'pcs', optional: false },
  { id: 'i2', productId: 'beet', name: 'Буряк', amount: 500, unit: 'g', optional: false },
  { id: 'i3', name: 'Сіль', amount: null, unit: 'toTaste', optional: false },
]);
const PASTA = recipe('pasta', 'Макарони по-флотськи', 2, [
  { id: 'i1', productId: 'onion', name: 'цибуля', amount: 1, unit: 'pcs', optional: false },
  { id: 'i2', productId: 'beet', name: 'Буряк', amount: 0.7, unit: 'kg', optional: false },
]);

describe('shopping merge', () => {
  beforeEach(() => {
    counter = 0;
  });

  it('adds compatible units in the unit a cook would say', () => {
    expect(addQuantities({ amount: 500, unit: 'g' }, { amount: 0.7, unit: 'kg' })).toEqual({
      amount: 1.2,
      unit: 'kg',
    });
    expect(addQuantities({ amount: null, unit: 'pcs' }, { amount: 2, unit: 'pcs' })).toEqual({
      amount: 2,
      unit: 'pcs',
    });
  });

  it('a recipe brings its ingredients for the chosen servings, minus «є вдома»', () => {
    expect(itemsFromRecipe(BORSCHT, 8, ['i3'])).toEqual([
      {
        productId: 'onion',
        name: 'Цибуля',
        amount: 4,
        unit: 'pcs',
        source: { recipeId: 'borscht', title: 'Борщ', amount: 4, unit: 'pcs' },
      },
      {
        productId: 'beet',
        name: 'Буряк',
        amount: 1000,
        unit: 'g',
        source: { recipeId: 'borscht', title: 'Борщ', amount: 1000, unit: 'g' },
      },
    ]);
  });

  it('two recipes merge by product and unit, remembering where each part came from', () => {
    const first = addToList([], itemsFromRecipe(BORSCHT, 4), context);
    expect(first.addedIds).toHaveLength(3);
    const second = addToList(first.items, itemsFromRecipe(PASTA, 2), context);

    expect(second.addedIds).toEqual([]);
    expect(second.mergedIds).toEqual(['item-1', 'item-2']);
    const onion = second.items.find(item => item.productId === 'onion')!;
    expect(onion).toMatchObject({ amount: 3, unit: 'pcs', department: 'produce', name: 'Цибуля' });
    expect(onion.sources.map(source => [source.title, source.amount])).toEqual([
      ['Борщ', 2],
      ['Макарони по-флотськи', 1],
    ]);
    expect(second.items.find(item => item.productId === 'beet')).toMatchObject({
      amount: 1.2,
      unit: 'kg',
    });
  });

  it('outside the catalogue the same name merges; another unit stays a row of its own', () => {
    const typed: IncomingItem[] = [
      { name: 'Молоко', amount: 1, unit: 'l' },
      { name: 'молоко ', amount: 500, unit: 'ml' },
      { name: 'Молоко', amount: 2, unit: 'cup' },
    ];
    const { items } = addToList([], typed, context);
    expect(items.map(item => [item.name, item.amount, item.unit])).toEqual([
      ['Молоко', 1.5, 'l'],
      ['Молоко', 2, 'cup'],
    ]);
  });

  it('a bought row is not topped up: more of it is a new row', () => {
    const { items } = addToList([], [{ name: 'Хліб', amount: 1, unit: 'pcs' }], context);
    const bought = items.map(item => ({ ...item, checked: true }));
    const next = addToList(bought, [{ name: 'Хліб', amount: 1, unit: 'pcs' }], context);
    expect(next.addedIds).toEqual(['item-2']);
    expect(next.items).toHaveLength(2);
  });

  it('the preview shows what joins the list and the total', () => {
    const { items } = addToList([], itemsFromRecipe(BORSCHT, 4), context);
    const rows = previewAdd(items, [
      ...itemsFromRecipe(PASTA, 2),
      { name: 'Сметана', amount: 200, unit: 'g' },
    ]);
    expect(rows.map(row => [row.name, row.total, row.existing?.id])).toEqual([
      ['Цибуля', { amount: 3, unit: 'pcs' }, 'item-1'],
      ['Буряк', { amount: 1.2, unit: 'kg' }, 'item-2'],
      ['Сметана', { amount: 200, unit: 'g' }, undefined],
    ]);
  });
});

describe('shopping list views', () => {
  const item = (patch: Partial<ShoppingItem>): ShoppingItem => ({
    id: 'x',
    name: 'x',
    amount: 1,
    unit: 'pcs',
    department: 'other',
    checked: false,
    sources: [],
    addedAt: 1,
    ...patch,
  });
  const ITEMS = [
    item({ id: 'a', name: 'Сіль', department: 'spices', addedAt: 3 }),
    item({
      id: 'b',
      name: 'Цибуля',
      department: 'produce',
      addedAt: 2,
      sources: [
        { recipeId: 'borscht', title: 'Борщ', amount: 2, unit: 'pcs' },
        { recipeId: 'pasta', title: 'Макарони', amount: 1, unit: 'pcs' },
      ],
    }),
    item({ id: 'c', name: 'Хліб', department: 'bakery', checked: true }),
  ];

  it('groups open rows by department in shop order, bought rows apart', () => {
    const { sections, bought } = groupItems(ITEMS, 'department');
    expect(sections.map(section => [section.id, section.items.map(row => row.id)])).toEqual([
      ['produce', ['b']],
      ['spices', ['a']],
    ]);
    expect(bought.map(row => row.id)).toEqual(['c']);
  });

  it('by recipe, a row of two recipes shows under both; typed rows go last', () => {
    const { sections } = groupItems(ITEMS, 'recipe');
    expect(sections.map(section => [section.id, section.items.map(row => row.id)])).toEqual([
      ['borscht', ['b']],
      ['pasta', ['b']],
      ['manual', ['a']],
    ]);
  });

  it('shares only what is left to buy, by department', () => {
    expect(
      shoppingListText(ITEMS, {
        department: id => id.toUpperCase(),
        line: row => row.name,
      }),
    ).toBe('PRODUCE\n• Цибуля\n\nSPICES\n• Сіль');
  });
});
