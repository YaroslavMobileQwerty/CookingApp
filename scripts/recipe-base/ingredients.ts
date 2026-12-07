import type { RecipeLocale } from '~/domain/recipe/types';
import type { Unit } from '~/domain/units/types';

import { decodeEntities } from './wikitext';

// One ingredient line of a wiki page («500 g grüner Speck», «1/2 kg de batata cozida») into an
// amount, one of our units and a name. What the line says that our units cannot hold (a clove, a
// tin) stays in the name, and the line gets a doubt for the reviewer.

export interface ParsedIngredient {
  name: string;
  amount: number | null;
  unit: Unit;
  optional: boolean;
  // Why the reviewer should look at this line; empty when it parsed cleanly.
  doubts: string[];
}

interface UnitWord {
  pattern: RegExp;
  unit: Unit;
  // Multiplier into the unit, for imperial measures.
  factor?: number;
}

const UNIT_WORDS: Record<RecipeLocale, UnitWord[]> = {
  de: [
    { pattern: /^(kg|kilogramm|kilo)\b/i, unit: 'kg' },
    { pattern: /^(g|gr|gramm)\b\.?/i, unit: 'g' },
    { pattern: /^(ml|milliliter)\b/i, unit: 'ml' },
    { pattern: /^(cl)\b/i, unit: 'ml', factor: 10 },
    { pattern: /^(dl)\b/i, unit: 'ml', factor: 100 },
    { pattern: /^(l|liter)\b/i, unit: 'l' },
    { pattern: /^(el|essl[öo]ffel)\b\.?/i, unit: 'tbsp' },
    { pattern: /^(tl|teel[öo]ffel)\b\.?/i, unit: 'tsp' },
    { pattern: /^(tassen?)\b/i, unit: 'cup' },
    { pattern: /^(prisen?|pr\.?|msp\.?|messerspitzen?)(?=\s|$)/i, unit: 'pinch' },
    { pattern: /^(st[üu]ck|stk)\b\.?/i, unit: 'pcs' },
  ],
  en: [
    { pattern: /^(kg|kilograms?|kilos?)\b/i, unit: 'kg' },
    { pattern: /^(g|grams?|grammes?)\b/i, unit: 'g' },
    { pattern: /^(ml|millilit(?:er|re)s?)\b/i, unit: 'ml' },
    { pattern: /^(l|lit(?:er|re)s?)\b/i, unit: 'l' },
    { pattern: /^(tbsp|tablespoons?|tbs|spoonfuls?)\b\.?/i, unit: 'tbsp' },
    { pattern: /^(tsp|teaspoons?)\b\.?/i, unit: 'tsp' },
    { pattern: /^(cups?)\b/i, unit: 'cup' },
    { pattern: /^(pinch(?:es)?|dash(?:es)?)\b/i, unit: 'pinch' },
    { pattern: /^(fl\.? ?oz|fluid ounces?)\b\.?/i, unit: 'ml', factor: 29.57 },
    { pattern: /^(oz|ounces?)\b\.?/i, unit: 'g', factor: 28.35 },
    { pattern: /^(lbs?|pounds?)\b\.?/i, unit: 'g', factor: 453.6 },
    { pattern: /^(pieces?|pcs|each|ea\.)(?=\s|$)/i, unit: 'pcs' },
  ],
  pt: [
    { pattern: /^(kg|quilos?|quilogramas?)\b/i, unit: 'kg' },
    { pattern: /^(g|gramas?)\b/i, unit: 'g' },
    { pattern: /^(ml|mililitros?)\b/i, unit: 'ml' },
    { pattern: /^(l|litros?)\b/i, unit: 'l' },
    // «colher de sopa», «colheres (sopa)», «colher (de sopa)»
    { pattern: /^(colher(?:es)?\s*(?:de\s+)?\(?(?:de\s+)?sopa\)?)/i, unit: 'tbsp' },
    // «colher de chá», «colher (chá)», «colher de (chá)»
    { pattern: /^(colher(?:es)?\s*(?:de\s+)?\(?(?:de\s+)?(?:chá|cha)\)?)/i, unit: 'tsp' },
    // «xícara de chá», «xícaras (chá)», «xícara (de chá)»
    {
      pattern: /^(x[íi]caras?(?:\s*\(?(?:de\s+)?(?:chá|cha)\)?)?|copos?(?: americanos?)?)/i,
      unit: 'cup',
    },
    { pattern: /^(pitadas?)\b/i, unit: 'pinch' },
    { pattern: /^(unidades?)\b/i, unit: 'pcs' },
  ],
  uk: [
    { pattern: /^(кг)/i, unit: 'kg' },
    { pattern: /^(г|гр)\b\.?/i, unit: 'g' },
    { pattern: /^(мл)/i, unit: 'ml' },
    { pattern: /^(л)\b/i, unit: 'l' },
    { pattern: /^(ст\.? ?л\.?)/i, unit: 'tbsp' },
    { pattern: /^(ч\.? ?л\.?)/i, unit: 'tsp' },
    { pattern: /^(шт)\b\.?/i, unit: 'pcs' },
  ],
};

const TO_TASTE: Record<RecipeLocale, RegExp> = {
  de: /\b(nach (geschmack|belieben)|etwas|zum (abschmecken|bestreuen|braten))\b/i,
  en: /\b(to taste|as needed|for (frying|serving|dusting))\b/i,
  pt: /\b(a gosto|q\.? ?b\.?|quanto baste|para (fritar|polvilhar|untar))\b/i,
  uk: /(за смаком|для смаження)/i,
};

const OPTIONAL: Record<RecipeLocale, RegExp> = {
  de: /\b(optional|nach belieben|wer mag)\b/i,
  en: /\b(optional|if desired)\b/i,
  pt: /\b(opcional|se desejar)\b/i,
  uk: /(за бажанням|необов'язково)/i,
};

const NUMBER_WORDS: Record<string, number> = {
  ein: 1,
  eine: 1,
  einen: 1,
  einer: 1,
  zwei: 2,
  drei: 3,
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  três: 3,
  tres: 3,
};

const VULGAR: Record<string, number> = {
  '½': 0.5,
  '¼': 0.25,
  '¾': 0.75,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
};

// «1», «1,5», «1/2», «1 1/2», «1½», «½»; returns the amount and the rest of the line.
const readNumber = (text: string): { value: number; rest: string } | null => {
  const done = (value: number, length: number) =>
    Number.isFinite(value) && value > 0 ? { value, rest: text.slice(length).trimStart() } : null;
  const mixed = /^(\d+)\s+(\d+)\s*\/\s*(\d+)/.exec(text);
  if (mixed) {
    return done(Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]), mixed[0].length);
  }
  const fraction = /^(\d+)\s*\/\s*(\d+)/.exec(text);
  if (fraction) return done(Number(fraction[1]) / Number(fraction[2]), fraction[0].length);
  const decimal = /^(\d+(?:[.,]\d+)?)\s*([½¼¾⅓⅔⅛⅜⅝⅞])?/u.exec(text);
  if (decimal) {
    const vulgar = decimal[2] ? (VULGAR[decimal[2]] ?? 0) : 0;
    return done(Number(decimal[1]!.replace(',', '.')) + vulgar, decimal[0].length);
  }
  const single = /^([½¼¾⅓⅔⅛⅜⅝⅞])/u.exec(text);
  if (single) return done(VULGAR[single[1]!] ?? 0, single[0].length);
  return null;
};

const round = (value: number): number => Math.round(value * 100) / 100;

export const parseIngredientLine = (line: string, locale: RecipeLocale): ParsedIngredient => {
  const doubts: string[] = [];
  let text = decodeEntities(line).replace(/\s+/g, ' ').trim();
  const optional = OPTIONAL[locale].test(text);

  // «ca. 200 g», «approx. 2», «etwa 3»
  text = text.replace(/^(ca\.?|circa|etwa|approx\.?|about|cerca de|aprox\.?)\s+/i, '');

  let amount: number | null = null;
  const number = readNumber(text);
  if (number) {
    amount = number.value;
    text = number.rest.trimStart();
    // «2–3», «2-3», «2 bis 3», «2 to 3», «2 a 3»: the lower amount.
    const range = /^(?:[-–—]|bis|to|a|ou|or|oder)\s*\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?\s*/i.exec(text);
    if (range) {
      text = text.slice(range[0].length);
      doubts.push('range');
    }
  } else if (locale === 'en' && /^(a )?couple of\s+/i.test(text)) {
    // «A couple of spoonfuls chopped dill»
    amount = 2;
    text = text.replace(/^(a )?couple of\s+/i, '');
  } else {
    const word = /^(\p{L}+)\s+/u.exec(text);
    const value = word ? NUMBER_WORDS[word[1]!.toLowerCase()] : undefined;
    if (word && value !== undefined) {
      amount = value;
      text = text.slice(word[0].length);
    }
  }

  let unit: Unit = 'pcs';
  if (amount !== null) {
    // `\b` treats «ü» as a non-letter, so «1 grüne Paprika» would read as «1 gr üne»: a unit word
    // only counts when no letter follows it.
    const unitMatch = (candidate: UnitWord) => {
      const found = candidate.pattern.exec(text)?.[0];
      return found !== undefined && !/^\p{L}/u.test(text.slice(found.length)) ? found : undefined;
    };
    const unitWord = UNIT_WORDS[locale].find(candidate => unitMatch(candidate) !== undefined);
    if (unitWord) {
      const matched = unitMatch(unitWord)!;
      text = text.slice(matched.length).trimStart();
      unit = unitWord.unit;
      if (unitWord.factor) {
        amount = round(amount * unitWord.factor);
        doubts.push('converted');
      }
    }
    // «120 g (1 cup or 8 oz) flour»: the other measures go.
    text = text.replace(/^\([^)]*\d[^)]*\)\s*/, '');
    // «1/2 kg de batata», «a pinch of salt»
    if (locale === 'pt') text = text.replace(/^(de|do|da)\s+/i, '');
    if (locale === 'en') text = text.replace(/^of\s+/i, '');
  }

  // «Salz und Pfeffer nach Geschmack», «salt, to taste», «sal a gosto»
  if (amount === null) {
    unit = 'toTaste';
    if (!TO_TASTE[locale].test(text)) doubts.push('noAmount');
  }

  const name = text
    .replace(TO_TASTE[locale], '')
    .replace(/\((optional|opcional)\)/i, '')
    // «Salt (to taste)» leaves «()» behind.
    .replace(/\(\s*\)/g, '')
    // Wikilivros marks the end of some lines with «--».
    .replace(/\s*-{2,}\s*$/, '')
    .replace(/[,;:.\s]+$/, '')
    .replace(/^[,;:\s]+/, '')
    .trim();
  if (!name) doubts.push('noName');

  return { name: name || line.trim(), amount, unit, optional, doubts };
};
