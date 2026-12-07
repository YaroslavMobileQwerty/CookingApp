// Units offered in the editor's unit sheet (docs/06-interactions/E-create.md, E3 · «Одиниця»).
export const UNITS = [
  'g',
  'kg',
  'ml',
  'l',
  'pcs',
  'tsp',
  'tbsp',
  'cup',
  'pinch',
  'toTaste',
] as const;

export type Unit = (typeof UNITS)[number];

export const isUnit = (value: unknown): value is Unit =>
  typeof value === 'string' && (UNITS as readonly string[]).includes(value);

export interface Quantity {
  // `null` only for units without an amount (`toTaste`).
  amount: number | null;
  unit: Unit;
}
