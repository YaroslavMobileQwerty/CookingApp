import { scaleIngredients } from '~/domain/recipe/scale';
import type { Recipe } from '~/domain/recipe/types';
import { normalizeMetric } from '~/domain/units/convert';
import type { Unit } from '~/domain/units/types';

import { DEFAULT_DEPARTMENT, type DepartmentId } from './departments';
import type { IncomingItem, ShoppingItem, ShoppingSource } from './types';

// Merging into the list by script, without AI (docs/05-open-questions.md, 15): the same product
// in a compatible unit becomes one row and the amounts add up. The same product is the same
// catalogue product, or, outside the catalogue, the same name.

// Units that add up, as multiples of the smallest one.
const FAMILIES: readonly Partial<Record<Unit, number>>[] = [
  { g: 1, kg: 1000 },
  { ml: 1, l: 1000 },
];

const familyOf = (unit: Unit) => FAMILIES.find(family => family[unit] !== undefined);

export const compatibleUnits = (a: Unit, b: Unit): boolean => {
  if (a === b) return true;
  const family = familyOf(a);
  return !!family && family[b] !== undefined;
};

// The name a cook would recognise as the same thing: case, spaces and accents aside.
export const normalizeName = (name: string): string =>
  name.toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();

export const itemKey = (item: { productId?: string; name: string }): string =>
  item.productId ? `p:${item.productId}` : `n:${normalizeName(item.name)}`;

interface Quantity {
  amount: number | null;
  unit: Unit;
}

const round = (value: number) => Math.round(value * 100) / 100;

// Adds two compatible quantities. A missing amount adds nothing; two missing stay missing.
export const addQuantities = (a: Quantity, b: Quantity): Quantity => {
  if (a.amount === null && b.amount === null) return { amount: null, unit: a.unit };
  if (a.amount === null) return b;
  if (b.amount === null) return a;
  if (a.unit === b.unit)
    return normalizeMetric({ amount: round(a.amount + b.amount), unit: a.unit });
  const family = familyOf(a.unit);
  const small = family
    ? (Object.entries(family).find(([, ratio]) => ratio === 1)?.[0] as Unit)
    : a.unit;
  const total = a.amount * (family?.[a.unit] ?? 1) + b.amount * (family?.[b.unit] ?? 1);
  return normalizeMetric({ amount: round(total), unit: small });
};

// One recipe's share of a row: two additions from the same recipe become one source.
const addSource = (sources: ShoppingSource[], source: ShoppingSource | undefined) => {
  if (!source) return sources;
  const same = sources.find(
    item => item.recipeId === source.recipeId && compatibleUnits(item.unit, source.unit),
  );
  if (!same) return [...sources, source];
  return sources.map(item => (item === same ? { ...item, ...addQuantities(item, source) } : item));
};

export interface AddContext {
  now: number;
  newId: () => string;
  departmentOf: (item: IncomingItem) => DepartmentId;
}

export interface AddResult {
  items: ShoppingItem[];
  // Rows that did not exist before, and rows whose amount changed (G2: highlighted for 2 s).
  addedIds: string[];
  mergedIds: string[];
}

// Finds the row an incoming product joins: the same product in a compatible unit, not yet bought.
// A bought row stays as it is: buying more is a new row.
const findTarget = (items: ShoppingItem[], incoming: IncomingItem) => {
  const key = itemKey(incoming);
  return items.find(
    item => !item.checked && itemKey(item) === key && compatibleUnits(item.unit, incoming.unit),
  );
};

export const addToList = (
  items: ShoppingItem[],
  incoming: IncomingItem[],
  context: AddContext,
): AddResult => {
  let next = [...items];
  const addedIds: string[] = [];
  const mergedIds: string[] = [];
  for (const entry of incoming) {
    const target = findTarget(next, entry);
    if (target) {
      const merged: ShoppingItem = {
        ...target,
        ...addQuantities(target, entry),
        productId: target.productId ?? entry.productId,
        sources: addSource(target.sources, entry.source),
      };
      next = next.map(item => (item.id === target.id ? merged : item));
      if (!addedIds.includes(target.id) && !mergedIds.includes(target.id)) {
        mergedIds.push(target.id);
      }
      continue;
    }
    const item: ShoppingItem = {
      id: context.newId(),
      ...(entry.productId ? { productId: entry.productId } : {}),
      name: entry.name.trim(),
      amount: entry.amount,
      unit: entry.unit,
      department: context.departmentOf(entry) ?? DEFAULT_DEPARTMENT,
      checked: false,
      sources: entry.source ? [entry.source] : [],
      addedAt: context.now,
    };
    next = [...next, item];
    addedIds.push(item.id);
  }
  return { items: next, addedIds, mergedIds };
};

// D1 «У список покупок», G2: a recipe's ingredients for the chosen servings, without the ones
// marked «є вдома».
export const itemsFromRecipe = (
  recipe: Recipe,
  servings: number,
  skipIngredientIds: readonly string[] = [],
): IncomingItem[] =>
  scaleIngredients(recipe, servings)
    .filter(ingredient => !skipIngredientIds.includes(ingredient.id))
    .map(ingredient => ({
      ...(ingredient.productId ? { productId: ingredient.productId } : {}),
      name: ingredient.name,
      amount: ingredient.amount,
      unit: ingredient.unit,
      source: {
        recipeId: recipe.id,
        title: recipe.title,
        amount: ingredient.amount,
        unit: ingredient.unit,
      },
    }));

// G2 preview: what each incoming product becomes. Products of several chosen recipes merge with
// each other and with the list; `with` names what it joins («разом із борщем: 4 шт»).
export interface PreviewRow {
  key: string;
  incoming: IncomingItem[];
  total: Quantity;
  name: string;
  productId?: string;
  // The row already in the list it merges into.
  existing?: ShoppingItem;
}

export const previewAdd = (items: ShoppingItem[], incoming: IncomingItem[]): PreviewRow[] => {
  const rows: PreviewRow[] = [];
  for (const entry of incoming) {
    const key = itemKey(entry);
    const row = rows.find(item => item.key === key && compatibleUnits(item.total.unit, entry.unit));
    if (row) {
      row.incoming.push(entry);
      row.total = addQuantities(row.total, entry);
      continue;
    }
    const existing = findTarget(items, entry);
    rows.push({
      key,
      incoming: [entry],
      total: existing ? addQuantities(existing, entry) : { amount: entry.amount, unit: entry.unit },
      name: existing?.name ?? entry.name,
      ...(entry.productId ? { productId: entry.productId } : {}),
      ...(existing ? { existing } : {}),
    });
  }
  return rows;
};
