import type { Recipe } from '~/domain/recipe/types';
import { DEFAULT_DEPARTMENT, type DepartmentId } from '~/domain/shopping/departments';
import { type AddResult, addToList, itemKey, itemsFromRecipe } from '~/domain/shopping/merge';
import { itemFromRow } from '~/domain/shopping/row';
import type { IncomingItem, ShoppingItem } from '~/domain/shopping/types';
import { findProduct } from '~/shared/api/products';
import { newUuid } from '~/shared/services/ids';
import { mergeRemote, pullChanges } from '~/shared/services/sync';
import { useShoppingListStore } from '~/shared/store/shoppingList';
import { queueEntryId, useSyncQueueStore } from '~/shared/store/syncQueue';

// The shopping list on the device (plan 3.1): every change lands in the store at once and goes to
// the sync queue as a `shopping_items` row (docs/02-architecture.md, «Синхронізація «спершу на
// пристрої»»; a checked row stays checked whichever device is newer).

const iso = (time: number) => new Date(time).toISOString();
const store = () => useShoppingListStore.getState();

const rowValues = (item: ShoppingItem) => ({
  product_id: item.productId ?? null,
  name: item.name,
  amount: item.amount,
  unit: item.unit,
  department: item.department,
  note: item.note ?? null,
  checked: item.checked,
  sources: item.sources,
  created_at: iso(item.addedAt),
  deleted_at: null,
});

const queueRow = (
  item: ShoppingItem,
  now: number,
  fields?: (keyof ReturnType<typeof rowValues>)[],
) => {
  const values = rowValues(item);
  useSyncQueueStore
    .getState()
    .enqueue(
      'shopping_items',
      { id: item.id },
      fields ? Object.fromEntries(fields.map(field => [field, values[field]])) : values,
      now,
    );
};

export const listItems = (): ShoppingItem[] => Object.values(store().items);

// A department the person chose in G3 wins; then the catalogue's; then «Інше».
const departmentOf = (item: { productId?: string; name: string }): DepartmentId =>
  store().departmentByKey[itemKey(item)] ??
  (item.productId ? findProduct(item.productId)?.department : undefined) ??
  DEFAULT_DEPARTMENT;

// G1 «Готово», G2 «Додати N позицій», D1 «У список покупок», C5 «Додати в покупки».
export const addItems = (incoming: IncomingItem[], now: number): AddResult => {
  const result = addToList(listItems(), incoming, { now, newId: newUuid, departmentOf });
  const changed = result.items.filter(
    item => result.addedIds.includes(item.id) || result.mergedIds.includes(item.id),
  );
  store().put(changed);
  changed.forEach(item => queueRow(item, now));
  return result;
};

// D1 «У список покупок»: the ingredients not marked «є вдома», for the chosen servings.
export const addRecipe = (
  recipe: Recipe,
  servings: number,
  skipIngredientIds: readonly string[],
  now: number,
): AddResult & { count: number } => {
  const incoming = itemsFromRecipe(recipe, servings, skipIngredientIds);
  const result = addItems(incoming, now);
  return { ...result, count: incoming.length };
};

// G1 «Кружечок».
export const setChecked = (id: string, checked: boolean, now: number): void => {
  const item = store().items[id];
  if (!item) return;
  const next = { ...item, checked };
  store().put([next]);
  queueRow(next, now, ['checked']);
};

// G1 swipe, G3 «Видалити», «Очистити куплене», «Очистити все». Returns what went, for «Скасувати».
export const deleteItems = (ids: string[], now: number): ShoppingItem[] => {
  const removed = ids.map(id => store().items[id]).filter((item): item is ShoppingItem => !!item);
  store().remove(removed.map(item => item.id));
  removed.forEach(item =>
    useSyncQueueStore
      .getState()
      .enqueue('shopping_items', { id: item.id }, { deleted_at: iso(now) }, now),
  );
  return removed;
};

// «Скасувати» after a deletion.
export const restoreItems = (items: ShoppingItem[], now: number): void => {
  store().put(items);
  items.forEach(item => queueRow(item, now));
};

export const clearBought = (now: number): ShoppingItem[] =>
  deleteItems(
    listItems()
      .filter(item => item.checked)
      .map(item => item.id),
    now,
  );

export const clearAll = (now: number): ShoppingItem[] =>
  deleteItems(
    listItems().map(item => item.id),
    now,
  );

export type ItemEdit = Partial<Pick<ShoppingItem, 'amount' | 'unit' | 'department' | 'note'>>;

// Rows other devices wrote (a field still waiting in this device's queue keeps its local value).
export const receiveShopping = (): Promise<number> =>
  pullChanges('shopping_items', rows => {
    const entries = useSyncQueueStore.getState().entries;
    const put: ShoppingItem[] = [];
    const gone: string[] = [];
    for (const row of rows) {
      const id = row.key.id;
      if (!id) continue;
      const pending = entries.find(entry => entry.id === queueEntryId('shopping_items', row.key));
      const outcome = itemFromRow(id, mergeRemote(row, pending));
      if (outcome?.kind === 'deleted') gone.push(id);
      else if (outcome) put.push(outcome.item);
    }
    if (put.length > 0) store().put(put);
    if (gone.length > 0) store().remove(gone);
  });

// G3 «Зберегти». The department is remembered for the product. Returns the fields that changed.
export const editItem = (id: string, edit: ItemEdit, now: number): (keyof ItemEdit)[] => {
  const item = store().items[id];
  if (!item) return [];
  const changed = (Object.keys(edit) as (keyof ItemEdit)[]).filter(
    field => (edit[field] ?? undefined) !== (item[field] ?? undefined),
  );
  if (changed.length === 0) return [];
  const note = edit.note?.trim();
  const next: ShoppingItem = { ...item, ...edit };
  if (!note) delete next.note;
  else next.note = note;
  store().put([next]);
  if (edit.department && changed.includes('department')) {
    store().rememberDepartment(itemKey(item), edit.department);
  }
  queueRow(next, now, changed);
  return changed;
};
