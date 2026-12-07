import type { Unit } from '~/domain/units/types';

import type { DepartmentId } from './departments';

// The shopping list (docs/06-interactions/G-shopping.md): one row per product and unit, with the
// recipes its amount came from.

// What one recipe put into a row: «разом із борщем: 4 шт», «з рецепта …».
export interface ShoppingSource {
  recipeId: string;
  title: string;
  amount: number | null;
  unit: Unit;
}

export interface ShoppingItem {
  id: string;
  productId?: string;
  name: string;
  // The total; `null` when nothing says how much («сіль», a line typed without an amount).
  amount: number | null;
  unit: Unit;
  department: DepartmentId;
  // G3 «Примітка», up to 80 characters.
  note?: string;
  checked: boolean;
  sources: ShoppingSource[];
  addedAt: number;
}

// A product on its way into the list, from a recipe or typed in G1.
export interface IncomingItem {
  productId?: string;
  name: string;
  amount: number | null;
  unit: Unit;
  source?: ShoppingSource;
}

export const NOTE_MAX_LENGTH = 80;
