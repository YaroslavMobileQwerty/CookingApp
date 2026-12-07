import type { Quantity, Unit } from './types';

// Units a quantity can be shown in. Recipes are stored in metric; the imperial ones appear only on
// screen, when the user picked «імперські» in A3 or I5.
export type DisplayUnit = Unit | 'oz' | 'lb' | 'flOz';

export interface DisplayQuantity {
  amount: number | null;
  unit: DisplayUnit;
}

const GRAMS_PER_OUNCE = 28.3495;
const OUNCES_PER_POUND = 16;
const ML_PER_FLUID_OUNCE = 29.5735;
const ML_PER_CUP = 240;
const ML_PER_LITRE = 1000;
const GRAMS_PER_KG = 1000;

// Kitchen scales and cups are read in halves and quarters, so «1,04 cup» shows as «1 cup».
// A small amount never rounds to nothing.
const HALF = 0.5;
const QUARTER = 0.25;
const roundToStep = (value: number, step: number) =>
  Math.max(step, Math.round(value / step) * step);

// Weight: ounces, a pound and more in pounds. Volume: fluid ounces, a cup and more in cups.
// Spoons, cups, pieces, pinches and «до смаку» are the same in both systems.
export const toImperial = ({ amount, unit }: Quantity): DisplayQuantity => {
  if (amount === null) return { amount, unit };

  if (unit === 'g' || unit === 'kg') {
    const ounces = (unit === 'kg' ? amount * GRAMS_PER_KG : amount) / GRAMS_PER_OUNCE;
    return ounces >= OUNCES_PER_POUND
      ? { amount: roundToStep(ounces / OUNCES_PER_POUND, QUARTER), unit: 'lb' }
      : { amount: roundToStep(ounces, HALF), unit: 'oz' };
  }
  if (unit === 'ml' || unit === 'l') {
    const millilitres = unit === 'l' ? amount * ML_PER_LITRE : amount;
    return millilitres >= ML_PER_CUP
      ? { amount: roundToStep(millilitres / ML_PER_CUP, QUARTER), unit: 'cup' }
      : { amount: roundToStep(millilitres / ML_PER_FLUID_OUNCE, HALF), unit: 'flOz' };
  }
  return { amount, unit };
};
