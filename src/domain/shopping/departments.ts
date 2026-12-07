// Shop departments for G1 (docs/06-interactions/G-shopping.md), in the order the list shows them.
// The words live in i18n (`shopping.departments.*`). The list itself is not in the docs yet
// (docs/owner-questions.md, Т51): this order follows a usual walk through a supermarket.
export const DEPARTMENTS = [
  'produce',
  'bakery',
  'meatFish',
  'dairyEggs',
  'grocery',
  'spices',
  'frozen',
  'drinks',
  'other',
] as const;

export type DepartmentId = (typeof DEPARTMENTS)[number];

// A product outside the catalogue goes to «Інше» (plan 3.1).
export const DEFAULT_DEPARTMENT: DepartmentId = 'other';

export const isDepartment = (value: unknown): value is DepartmentId =>
  typeof value === 'string' && (DEPARTMENTS as readonly string[]).includes(value);

export const departmentRank = (department: DepartmentId): number => DEPARTMENTS.indexOf(department);
