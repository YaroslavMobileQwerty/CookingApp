import type { DisplayQuantity, DisplayUnit } from './imperial';

// Grams and millilitres are whole numbers; everything else keeps up to two decimals.
const FRACTION_DIGITS: Record<DisplayUnit, number> = {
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
  oz: 2,
  lb: 2,
  flOz: 2,
};

export interface FormattedQuantity {
  // Locale-formatted number, or `null` for units without an amount.
  amount: string | null;
  unit: DisplayUnit;
  // Pass as i18next `count` so the unit label takes the right plural form.
  count: number;
}

const roundTo = (value: number, digits: number) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

// Building an Intl formatter is slow on Hermes for Android (it goes through ICU each time), and the
// cooking screen formats every ingredient once a second: one formatter per locale and precision.
const numberFormats = new Map<string, Intl.NumberFormat>();

export const formatNumber = (value: number, locale: string, maximumFractionDigits = 2): string => {
  const key = `${locale}|${maximumFractionDigits}`;
  let format = numberFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(locale, { maximumFractionDigits, useGrouping: false });
    numberFormats.set(key, format);
  }
  return format.format(value);
};

export const formatQuantity = (
  { amount, unit }: DisplayQuantity,
  locale: string,
): FormattedQuantity => {
  if (amount === null) return { amount: null, unit, count: 1 };

  const digits = FRACTION_DIGITS[unit];
  const rounded = roundTo(amount, digits);
  return { amount: formatNumber(rounded, locale, digits), unit, count: rounded };
};
