import { UNITS, type Unit } from '~/domain/units/types';

import { DEFAULT_DEPARTMENT, isDepartment } from './departments';
import type { ShoppingItem, ShoppingSource } from './types';

// A `shopping_items` row another device wrote, as the list keeps it. The server checks lengths and
// amounts; this checks what the app needs to show the row and drops what it cannot read.

const isUnit = (value: unknown): value is Unit =>
  typeof value === 'string' && (UNITS as readonly string[]).includes(value);

const amountOf = (value: unknown): number | null => {
  const amount = typeof value === 'string' ? Number(value) : value;
  return typeof amount === 'number' && Number.isFinite(amount) && amount >= 0 ? amount : null;
};

const sourceOf = (value: unknown): ShoppingSource | null => {
  if (!value || typeof value !== 'object') return null;
  const { recipeId, title, amount, unit } = value as Record<string, unknown>;
  if (typeof recipeId !== 'string' || typeof title !== 'string' || !isUnit(unit)) return null;
  return { recipeId, title, amount: amountOf(amount), unit };
};

export type RowOutcome = { kind: 'deleted' } | { kind: 'item'; item: ShoppingItem } | null;

export const itemFromRow = (id: string, values: Record<string, unknown>): RowOutcome => {
  if (values.deleted_at) return { kind: 'deleted' };
  const { name, unit, department, note, product_id: productId, created_at: createdAt } = values;
  if (typeof name !== 'string' || name.trim() === '' || !isUnit(unit)) return null;
  const sources = Array.isArray(values.sources)
    ? values.sources.map(sourceOf).filter((source): source is ShoppingSource => !!source)
    : [];
  const addedAt = typeof createdAt === 'string' ? Date.parse(createdAt) : NaN;
  return {
    kind: 'item',
    item: {
      id,
      ...(typeof productId === 'string' ? { productId } : {}),
      name,
      amount: amountOf(values.amount),
      unit,
      department: isDepartment(department) ? department : DEFAULT_DEPARTMENT,
      ...(typeof note === 'string' && note.trim() !== '' ? { note } : {}),
      checked: values.checked === true,
      sources,
      addedAt: Number.isFinite(addedAt) ? addedAt : 0,
    },
  };
};
