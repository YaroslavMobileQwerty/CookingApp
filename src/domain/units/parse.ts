import type { Unit } from './types';

// Typed amounts and pasted ingredient lists (docs/06-interactions/E-create.md, E3): «1/2»,
// «0,5», «1 1/2» and «назва — кількість — одиниця».

// The amount in a field: a number, a decimal with a comma or a point, a fraction, or a whole
// number and a fraction. Empty is `null` («до смаку» or not filled yet); anything else
// unreadable is `undefined`.
export const parseAmount = (text: string): number | null | undefined => {
  const value = text.trim().replace(',', '.');
  if (value.length === 0) return null;
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(value);
  if (mixed) {
    const [, whole, top, bottom] = mixed.map(Number);
    return bottom ? (whole ?? 0) + (top ?? 0) / bottom : undefined;
  }
  const fraction = /^(\d+)\/(\d+)$/.exec(value);
  if (fraction) {
    const [, top, bottom] = fraction.map(Number);
    return bottom ? (top ?? 0) / bottom : undefined;
  }
  if (!/^\d+(\.\d+)?$/.test(value)) return undefined;
  const number = Number(value);
  return number > 0 ? number : undefined;
};

export interface ParsedIngredientLine {
  line: string;
  // Null when the line could not be read; the preview highlights it.
  parsed: { name: string; amount: number | null; unit: Unit } | null;
}

const AMOUNT = String.raw`(\d+(?:[.,]\d+)?(?:\s+\d+\/\d+)?|\d+\/\d+)`;
const SEPARATOR = /\s+[—–-]\s+|\t/;

// `unitWords` maps every way a unit is written in the user's language («г», «гр», «ст. л.») to
// the unit, lower case. The words come from i18n, so the screen passes them in.
export const parseIngredientLines = (
  text: string,
  unitWords: Record<string, Unit>,
  fallbackUnit: Unit = 'pcs',
): ParsedIngredientLine[] => {
  const words = Object.keys(unitWords).sort((a, b) => b.length - a.length);
  const unitOf = (word: string | undefined): Unit | undefined =>
    word === undefined ? undefined : unitWords[word.trim().toLowerCase()];
  const unitPattern = words.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');

  const readQuantity = (part: string): { amount: number | null; unit: Unit } | null => {
    const value = part.trim();
    const onlyUnit = unitOf(value);
    if (onlyUnit) return { amount: null, unit: onlyUnit };
    const match = new RegExp(`^${AMOUNT}\\s*(${unitPattern})?\\.?$`, 'i').exec(value);
    if (!match) return null;
    const amount = parseAmount(match[1] ?? '');
    if (amount === undefined) return null;
    return { amount, unit: unitOf(match[2]) ?? fallbackUnit };
  };

  return text
    .split('\n')
    .map(line => line.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, '').trim())
    .filter(line => line.length > 0)
    .map(line => {
      const parts = line.split(SEPARATOR).map(part => part.trim());
      if (parts.length >= 2) {
        const [name = '', ...rest] = parts;
        const quantity = readQuantity(rest.join(' '));
        return { line, parsed: quantity && name ? { name, ...quantity } : null };
      }
      // «Борошно 200 г»: the quantity at the end.
      const trailing = new RegExp(`^(.+?)\\s+${AMOUNT}\\s*(${unitPattern})?\\.?$`, 'i').exec(line);
      if (trailing) {
        const amount = parseAmount(trailing[2] ?? '');
        if (amount !== undefined && trailing[1]) {
          return {
            line,
            parsed: {
              name: trailing[1].trim(),
              amount,
              unit: unitOf(trailing[3]) ?? fallbackUnit,
            },
          };
        }
      }
      // «Сіль до смаку» and lines without a number: the name alone, to taste when it says so.
      const toTaste = Object.entries(unitWords).find(
        ([word, unit]) => unit === 'toTaste' && line.toLowerCase().endsWith(` ${word}`),
      );
      if (toTaste) {
        return {
          line,
          parsed: { name: line.slice(0, -toTaste[0].length).trim(), amount: null, unit: 'toTaste' },
        };
      }
      return { line, parsed: null };
    });
};
