// Plural categories for the app's languages, by the CLDR rules. Hermes on iOS ships without
// `Intl.PluralRules`, and i18next then falls back to «one / other», which gives «5 конфорки»
// instead of «5 конфорок». Installed only when the engine has no rules of its own.

type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

const CATEGORIES: Record<string, PluralCategory[]> = {
  uk: ['one', 'few', 'many', 'other'],
  pt: ['one', 'many', 'other'],
  en: ['one', 'other'],
  de: ['one', 'other'],
};

const languageOf = (locale: string): string => locale.split(/[-_]/)[0]?.toLowerCase() ?? '';

export const selectPlural = (locale: string, count: number): PluralCategory => {
  const n = Math.abs(count);
  const integer = Math.floor(n);
  const isInteger = integer === n;
  const lastDigit = integer % 10;
  const lastTwo = integer % 100;

  switch (languageOf(locale)) {
    case 'uk':
      if (!isInteger) return 'other';
      if (lastDigit === 1 && lastTwo !== 11) return 'one';
      if (lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'few';
      return 'many';
    case 'pt':
      if (integer === 0 || integer === 1) return 'one';
      if (isInteger && integer % 1_000_000 === 0) return 'many';
      return 'other';
    default:
      return isInteger && integer === 1 ? 'one' : 'other';
  }
};

class AppPluralRules {
  private readonly locale: string;

  constructor(locales?: string | string[]) {
    const first = Array.isArray(locales) ? locales[0] : locales;
    this.locale = first && languageOf(first) in CATEGORIES ? languageOf(first) : 'en';
  }

  select(count: number): PluralCategory {
    return selectPlural(this.locale, count);
  }

  resolvedOptions() {
    return { locale: this.locale, pluralCategories: CATEGORIES[this.locale] ?? ['one', 'other'] };
  }
}

export const installPluralRules = (): void => {
  if (typeof Intl === 'undefined' || typeof Intl.PluralRules === 'function') return;
  Object.defineProperty(Intl, 'PluralRules', {
    value: AppPluralRules,
    configurable: true,
    writable: true,
  });
};
