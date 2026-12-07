import type { Recipe } from '~/domain/recipe/types';
import type { ShoppingItem } from '~/domain/shopping/types';
import {
  addItems,
  addRecipe,
  clearBought,
  deleteItems,
  editItem,
  receiveShopping,
  restoreItems,
  setChecked,
} from '~/shared/services/shopping';
import { pullChanges, type RemoteRow } from '~/shared/services/sync';
import { useShoppingListStore } from '~/shared/store/shoppingList';
import { useSyncQueueStore } from '~/shared/store/syncQueue';

jest.mock('~/shared/services/sync', () => ({
  ...jest.requireActual('~/shared/services/sync'),
  pullChanges: jest.fn(),
}));

let counter = 0;
jest.mock('~/shared/services/ids', () => ({
  newUuid: () => `id-${(counter += 1)}`,
}));

const RECIPE = {
  id: 'r1',
  title: 'Борщ',
  servings: 4,
  ingredients: [
    { id: 'i1', name: 'Буряк', amount: 2, unit: 'pcs' },
    { id: 'i2', name: 'Сіль', amount: null, unit: 'toTaste' },
  ],
} as unknown as Recipe;

const queue = () => useSyncQueueStore.getState().entries;
const items = () => useShoppingListStore.getState().items;

beforeEach(() => {
  counter = 0;
  useShoppingListStore.setState({
    items: {},
    departmentByKey: {},
    sort: 'department',
    collapsed: [],
  });
  useSyncQueueStore.setState({ entries: [] });
});

describe('addItems', () => {
  it('keeps typed items on the device and queues each row', () => {
    const result = addItems([{ name: 'Молоко', amount: null, unit: 'pcs' }], 100);

    expect(result.addedIds).toEqual(['id-1']);
    expect(items()['id-1']).toMatchObject({ name: 'Молоко', department: 'other', checked: false });
    expect(queue()).toHaveLength(1);
    expect(queue()[0]).toMatchObject({ table: 'shopping_items', key: { id: 'id-1' } });
  });

  it('files a catalogue product under the catalogue department unless one was chosen', () => {
    addItems([{ name: 'Молоко', productId: 'milk', amount: 1, unit: 'l' }], 100);
    expect(items()['id-1']).toMatchObject({ department: 'dairyEggs' });

    useShoppingListStore.getState().rememberDepartment('p:butter', 'frozen');
    addItems([{ name: 'Масло', productId: 'butter', amount: 1, unit: 'pcs' }], 110);
    expect(items()['id-2']).toMatchObject({ department: 'frozen' });
  });

  it('merges the same product into the unchecked row and uses the remembered department', () => {
    addItems([{ name: 'Цибуля', amount: 1, unit: 'pcs' }], 100);
    editItem('id-1', { department: 'produce' }, 110);
    const second = addItems([{ name: 'цибуля', amount: 2, unit: 'pcs' }], 120);

    expect(second.mergedIds).toEqual(['id-1']);
    expect(items()['id-1']).toMatchObject({ amount: 3, department: 'produce' });

    setChecked('id-1', true, 130);
    addItems([{ name: 'Цибуля', amount: 1, unit: 'pcs' }], 140);
    expect(Object.values(items()).find(item => item.id !== 'id-1')).toMatchObject({
      department: 'produce',
      checked: false,
    });
  });
});

describe('addRecipe', () => {
  it('adds the ingredients not marked as at home, scaled to the servings', () => {
    const result = addRecipe(RECIPE, 8, ['i2'], 100);

    expect(result.count).toBe(1);
    expect(Object.values(items())).toEqual([
      expect.objectContaining({
        name: 'Буряк',
        amount: 4,
        sources: [{ recipeId: 'r1', title: 'Борщ', amount: 4, unit: 'pcs' }],
      }),
    ]);
  });
});

describe('setChecked', () => {
  it('queues only the checked field', () => {
    addItems([{ name: 'Хліб', amount: 1, unit: 'pcs' }], 100);
    useSyncQueueStore.setState({ entries: [] });

    setChecked('id-1', true, 200);

    expect(items()['id-1']?.checked).toBe(true);
    expect(queue()[0]?.values).toEqual({ checked: true });
  });
});

describe('deleteItems and restoreItems', () => {
  it('marks the rows deleted for the server and brings them back on undo', () => {
    addItems(
      [
        { name: 'Хліб', amount: 1, unit: 'pcs' },
        { name: 'Сир', amount: 200, unit: 'g' },
      ],
      100,
    );
    setChecked('id-1', true, 110);

    const removed = clearBought(200);

    expect(removed.map(item => item.id)).toEqual(['id-1']);
    expect(items()['id-1']).toBeUndefined();
    expect(queue().find(entry => entry.key.id === 'id-1')?.values).toMatchObject({
      deleted_at: new Date(200).toISOString(),
    });

    restoreItems(removed, 300);
    expect(items()['id-1']?.checked).toBe(true);
    expect(queue().find(entry => entry.key.id === 'id-1')?.values).toMatchObject({
      deleted_at: null,
    });

    expect(deleteItems(['missing'], 400)).toEqual([]);
  });
});

describe('editItem', () => {
  it('returns the changed fields, trims the note and drops an empty one', () => {
    addItems([{ name: 'Сир', amount: 200, unit: 'g' }], 100);

    expect(editItem('id-1', { amount: 300, note: '  твердий ' }, 110)).toEqual(['amount', 'note']);
    expect(items()['id-1']).toMatchObject({ amount: 300, note: 'твердий' });

    expect(editItem('id-1', { amount: 300 }, 120)).toEqual([]);
    editItem('id-1', { note: '' }, 130);
    expect(items()['id-1']?.note).toBeUndefined();
  });
});

describe('receiveShopping', () => {
  const row = (id: string, values: Record<string, unknown>): RemoteRow => ({
    key: { id },
    values,
    clock: {},
    updatedAt: '2026-12-06T10:00:00Z',
  });

  it('keeps rows from other devices and drops deleted ones', async () => {
    const local: ShoppingItem = {
      id: 'gone',
      name: 'Олія',
      amount: null,
      unit: 'pcs',
      department: 'grocery',
      checked: false,
      sources: [],
      addedAt: 1,
    };
    useShoppingListStore.getState().put([local]);
    jest.mocked(pullChanges).mockImplementation(async (_table, onRows) => {
      onRows([
        row('a', {
          name: 'Яйця',
          amount: '10',
          unit: 'pcs',
          department: 'dairyEggs',
          checked: true,
          sources: [{ recipeId: 'r1', title: 'Омлет', amount: 10, unit: 'pcs' }, { bad: 1 }],
          created_at: '2026-12-06T09:00:00Z',
          deleted_at: null,
        }),
        row('gone', { deleted_at: '2026-12-06T09:30:00Z' }),
        row('broken', { name: '', unit: 'pcs' }),
      ]);
      return 3;
    });

    await receiveShopping();

    expect(items().a).toMatchObject({
      name: 'Яйця',
      amount: 10,
      department: 'dairyEggs',
      checked: true,
      sources: [{ recipeId: 'r1', title: 'Омлет', amount: 10, unit: 'pcs' }],
    });
    expect(items().gone).toBeUndefined();
    expect(items().broken).toBeUndefined();
  });
});
