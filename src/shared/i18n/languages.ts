export const SUPPORTED_LANGUAGES = ['uk', 'en', 'de', 'pt'] as const;

export type Language = (typeof SUPPORTED_LANGUAGES)[number];

// Used when the device language is none of the four. Unconfirmed: the docs do not name one yet.
export const FALLBACK_LANGUAGE: Language = 'en';

const isLanguage = (code: string): code is Language =>
  SUPPORTED_LANGUAGES.some(language => language === code);

// Picks the first device language the app ships. `pt-PT` maps to `pt` too: the app has one
// Portuguese file, in the Brazilian variant.
export const pickLanguage = (deviceLanguageCodes: readonly (string | null)[]): Language => {
  for (const code of deviceLanguageCodes) {
    const base = code?.toLowerCase().split('-')[0];
    if (base && isLanguage(base)) {
      return base;
    }
  }
  return FALLBACK_LANGUAGE;
};
