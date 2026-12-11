import type { Unit } from './types';

// Typed amounts and pasted ingredient lists (docs/06-interactions/E-create.md, E3): «1/2»,
// «0,5», «1 1/2», and ingredient lines in the shapes people paste them.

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
  // «Заправка:» — a heading inside the list. It is shown in the preview and adds nothing.
  isHeading?: boolean;
}

const VULGAR_FRACTIONS: Record<string, string> = {
  '½': '1/2',
  '⅓': '1/3',
  '⅔': '2/3',
  '¼': '1/4',
  '¾': '3/4',
  '⅕': '1/5',
  '⅛': '1/8',
};

const NUMBER = String.raw`\d+(?:[.,]\d+)?(?:\s+\d+\/\d+)?|\d+\/\d+`;
// «2-3»: a range; the larger end is taken, so the shopping list has enough.
const AMOUNT = String.raw`(${NUMBER})(?:\s*[-–—]\s*(${NUMBER}))?`;
// «борошно — 200 г», «борошно: 200 г», a tab from a spreadsheet. A hyphen counts only between
// spaces, so «напів-» words stay whole.
const SEPARATOR = /\s*[—–]\s*|\s+-\s+|\t|:\s+/;
// A unit word ends where the letters end: «г» must not take the start of «гірчиця».
const WORD_END = String.raw`(?![\p{L}])`;

const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Every spelling a unit is matched by: as written, without the last dot, without spaces
// («ч.л.» for «ч. л.»), or both.
const spellings = (unitWords: Record<string, Unit>): Map<string, Unit> => {
  const map = new Map<string, Unit>();
  Object.entries(unitWords).forEach(([word, unit]) => {
    const lower = word.trim().toLowerCase();
    if (!lower) return;
    const joined = lower.replace(/\s+/g, '');
    [lower, lower.replace(/\.$/, ''), joined, joined.replace(/\.$/, '')].forEach(each => {
      if (each && !map.has(each)) map.set(each, unit);
    });
  });
  return map;
};

const normalize = (line: string): string =>
  line
    .replace(/^\s*(?:[-•*·–—]|\d+[.)])\s+/, '')
    .replace(/(\d)\s*([½⅓⅔¼¾⅕⅛])/g, (_, digit: string, fraction: string) => {
      return `${digit} ${VULGAR_FRACTIONS[fraction] ?? ''}`;
    })
    .replace(/[½⅓⅔¼¾⅕⅛]/g, fraction => VULGAR_FRACTIONS[fraction] ?? '')
    .replace(/\s+/g, ' ')
    .replace(/[;,]$/, '')
    .trim();

// `unitWords` maps every way a unit is written in the user's language («г», «грам», «ст. л.»,
// «столова ложка») to the unit. The words come from i18n, so the screen passes them in.
//
// A line is read, in this order, as: «назва — кількість», «назва кількість одиниця»,
// «кількість одиниця назва», «назва до смаку», and else as the name alone, with the amount left
// empty to fill in. A line that ends with «:» and has no number is a heading.
export const parseIngredientLines = (
  text: string,
  unitWords: Record<string, Unit>,
  fallbackUnit: Unit = 'pcs',
): ParsedIngredientLine[] => {
  const units = spellings(unitWords);
  const unitPattern = [...units.keys()]
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join('|');
  const unitGroup = unitPattern ? `(?:(${unitPattern})${WORD_END}\\.?)?` : '()?';
  const unitOf = (word: string | undefined): Unit | undefined =>
    word === undefined ? undefined : units.get(word.trim().toLowerCase().replace(/\.$/, ''));
  const toTasteWords = [...units.entries()]
    .filter(([, unit]) => unit === 'toTaste')
    .map(([word]) => word)
    .sort((a, b) => b.length - a.length);

  const amountOf = (low: string | undefined, high: string | undefined) => {
    const first = parseAmount(low ?? '');
    if (first === undefined || first === null) return undefined;
    if (high === undefined) return first;
    const second = parseAmount(high);
    return second ? Math.max(first, second) : first;
  };

  const quantity = new RegExp(`^${AMOUNT}\\s*${unitGroup}$`, 'iu');
  const trailing = new RegExp(`^(.+?)[\\s,:]+${AMOUNT}\\s*${unitGroup}$`, 'iu');
  const leading = new RegExp(`^${AMOUNT}\\s*${unitGroup}\\s+(.+)$`, 'iu');

  const readQuantity = (part: string): { amount: number | null; unit: Unit } | null => {
    const value = part.trim().replace(/\.$/, '');
    const onlyUnit = unitOf(value);
    if (onlyUnit) return { amount: null, unit: onlyUnit };
    const match = quantity.exec(value);
    if (!match) return null;
    const amount = amountOf(match[1], match[2]);
    if (amount === undefined) return null;
    return { amount, unit: unitOf(match[3]) ?? fallbackUnit };
  };

  const isName = (name: string | undefined): name is string =>
    name !== undefined && /\p{L}/u.test(name) && !/\d$/.test(name);

  const read = (line: string): ParsedIngredientLine => {
    const bare = line.replace(/\.$/, '');

    // «Борошно — 200 г», «Борошно: 200 г».
    const parts = bare.split(SEPARATOR).map(part => part.trim());
    if (parts.length >= 2) {
      const [name = '', ...rest] = parts;
      const read = readQuantity(rest.join(' '));
      if (read && isName(name)) return { line, parsed: { name, ...read } };
    }

    // «Борошно 200 г».
    // A name that ends with a digit came from «2:1» or «2–3»: not a quantity at the end.
    const end = trailing.exec(bare);
    if (isName(end?.[1])) {
      const amount = amountOf(end[2], end[3]);
      if (amount !== undefined) {
        return {
          line,
          parsed: { name: end[1].trim(), amount, unit: unitOf(end[4]) ?? fallbackUnit },
        };
      }
    }

    // «200 г борошна», «2 яйця», «1 столова ложка олії».
    const start = leading.exec(bare);
    if (start && isName(start[4])) {
      const amount = amountOf(start[1], start[2]);
      if (amount !== undefined) {
        return {
          line,
          parsed: { name: start[4].trim(), amount, unit: unitOf(start[3]) ?? fallbackUnit },
        };
      }
    }

    // «Сіль до смаку», «сіль за смаком».
    const lower = bare.toLowerCase();
    const toTaste = toTasteWords.find(word => lower.endsWith(` ${word}`));
    if (toTaste) {
      const name = bare
        .slice(0, -toTaste.length)
        .replace(/[\s,:—–-]+$/, '')
        .trim();
      if (name) return { line, parsed: { name, amount: null, unit: 'toTaste' } };
    }

    // «Заправка:».
    if (bare.endsWith(':') && !/\d/.test(bare)) return { line, parsed: null, isHeading: true };

    // «Томат»: the name alone; the amount stays empty to fill in.
    if (/\p{L}/u.test(bare)) {
      return { line, parsed: { name: bare, amount: null, unit: fallbackUnit } };
    }
    return { line, parsed: null };
  };

  return text
    .split('\n')
    .map(normalize)
    .filter(line => line.length > 0)
    .map(read);
};
