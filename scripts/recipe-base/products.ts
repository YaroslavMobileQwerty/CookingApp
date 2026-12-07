import { PRODUCT_TAGS } from '~/domain/products/catalog';
import type { RecipeLocale } from '~/domain/recipe/types';
import { type Unit, UNITS } from '~/domain/units/types';

// The products catalogue is built by this pipeline (docs/05-open-questions.md, 13): every product
// has a shop department and a name with aliases in each release language; it is loaded into
// `products` and `product_names`. A name the catalogue does not know goes to a queue, and the
// recipe links to the product once it is added.

export interface CatalogProduct {
  id: string;
  // Shop department code for G1; the words live in i18n (plan 3.1).
  department: string;
  names: Partial<Record<RecipeLocale, { name: string; aliases: string[] }>>;
  // What the product is made of, for the C2/C3 diet and allergy filters (`products.tags`), in
  // the app's vocabulary (`PRODUCT_TAGS`, domain/products/catalog.ts).
  tags?: string[];
  // The unit a tap on the product's suggestion in E3 puts in (`products.default_unit`, Т80): one
  // of the editor's units.
  default_unit: Unit;
}

export type MatchKind = 'exact' | 'partial';

export interface ProductMatch {
  productId: string;
  kind: MatchKind;
}

const fold = (text: string): string =>
  text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Crude plural folding, enough to meet «Zwiebeln» with «Zwiebel» and «ovos» with «ovo».
const STEMS: Record<RecipeLocale, RegExp> = {
  de: /(en|n|e|s)$/,
  en: /(es|s)$/,
  pt: /(oes|aes|es|s)$/,
  uk: /(и|і|ів|ок)$/,
};

const stem = (word: string, locale: RecipeLocale): string =>
  word.length > 4 ? word.replace(STEMS[locale], '') : word;

const stemPhrase = (phrase: string, locale: RecipeLocale): string =>
  phrase
    .split(' ')
    .map(word => stem(word, locale))
    .join(' ');

export interface ProductIndex {
  match: (name: string, locale: RecipeLocale) => ProductMatch | null;
}

export const buildProductIndex = (catalog: CatalogProduct[]): ProductIndex => {
  const byLocale = new Map<RecipeLocale, Map<string, string>>();
  for (const product of catalog) {
    for (const [locale, names] of Object.entries(product.names) as [
      RecipeLocale,
      { name: string; aliases: string[] },
    ][]) {
      const index = byLocale.get(locale) ?? new Map<string, string>();
      for (const word of [names.name, ...names.aliases]) {
        const folded = fold(word);
        if (!folded) continue;
        index.set(folded, product.id);
        index.set(stemPhrase(folded, locale), product.id);
      }
      byLocale.set(locale, index);
    }
  }

  return {
    match: (name, locale) => {
      const index = byLocale.get(locale);
      if (!index) return null;
      const folded = fold(name);
      const whole = index.get(folded) ?? index.get(stemPhrase(folded, locale));
      if (whole) return { productId: whole, kind: 'exact' };
      // «Zwiebeln, fein gewürfelt», «grüner Speck»: the longest run of words that names a product.
      const words = folded.split(' ');
      for (let length = words.length - 1; length >= 1; length -= 1) {
        for (let start = 0; start + length <= words.length; start += 1) {
          const phrase = words.slice(start, start + length).join(' ');
          const found = index.get(phrase) ?? index.get(stemPhrase(phrase, locale));
          if (found) return { productId: found, kind: 'partial' };
        }
      }
      return null;
    },
  };
};

export interface QueuedName {
  locale: RecipeLocale;
  name: string;
  count: number;
  recipeIds: string[];
}

// Adds unmatched names to the queue, counting how many recipes need each.
export const queueNames = (
  queue: QueuedName[],
  names: { locale: RecipeLocale; name: string }[],
  recipeId: string,
): QueuedName[] => {
  const next = queue.map(entry => ({ ...entry, recipeIds: [...entry.recipeIds] }));
  for (const { locale, name } of names) {
    const key = fold(name);
    const entry = next.find(item => item.locale === locale && fold(item.name) === key);
    if (!entry) {
      next.push({ locale, name, count: 1, recipeIds: [recipeId] });
    } else if (!entry.recipeIds.includes(recipeId)) {
      entry.count += 1;
      entry.recipeIds.push(recipeId);
    }
  }
  return next.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};

export const validateCatalog = (catalog: CatalogProduct[]): string[] => {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const product of catalog) {
    if (!/^[a-z0-9][a-z0-9_-]*$/.test(product.id)) problems.push(`${product.id}: bad id`);
    if (ids.has(product.id)) problems.push(`${product.id}: duplicate id`);
    ids.add(product.id);
    if (!product.department) problems.push(`${product.id}: no department`);
    if (!product.default_unit) problems.push(`${product.id}: no default unit`);
    else if (!(UNITS as readonly string[]).includes(product.default_unit)) {
      problems.push(`${product.id}: unknown unit «${product.default_unit}»`);
    }
    for (const tag of product.tags ?? []) {
      if (!(PRODUCT_TAGS as readonly string[]).includes(tag)) {
        problems.push(`${product.id}: unknown tag «${tag}»`);
      }
    }
    for (const locale of ['uk', 'en', 'de', 'pt'] as const) {
      if (!product.names[locale]?.name) problems.push(`${product.id}: no ${locale} name`);
    }
  }
  return problems;
};
