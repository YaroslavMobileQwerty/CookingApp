import type { Quantity, Unit } from './types';

// Grams and millilitres are whole numbers; everything else keeps up to two decimals.
const FRACTION_DIGITS: Record<Unit, number> = {
  g: 0,
  ml: 0,
  kg: 2,
  l: 2,
  pcs: 2,
  tsp: 2,
  tbsp: 2,
  cup: 2,
  pinch: 2,
  toTaste: 0,
};

export interface FormattedQuantity {
  // Locale-formatted number, or `null` for units without an amount.
  amount: string | null;
  unit: Unit;
  // Pass as i18next `count` so the unit label takes the right plural form.
  count: number;
}

const roundTo = (value: number, digits: number) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

export const formatNumber = (value: number, locale: string, maximumFractionDigits = 2): string =>
  new Intl.NumberFormat(locale, { maximumFractionDigits, useGrouping: false }).format(value);

export const formatQuantity = ({ amount, unit }: Quantity, locale: string): FormattedQuantity => {
  if (amount === null) return { amount: null, unit, count: 1 };

  const digits = FRACTION_DIGITS[unit];
  const rounded = roundTo(amount, digits);
  return { amount: formatNumber(rounded, locale, digits), unit, count: rounded };
};
