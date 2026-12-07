import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { FALLBACK_LANGUAGE, pickLanguage } from './languages';
import de from './locales/de.json';
import en from './locales/en.json';
import pt from './locales/pt.json';
import uk from './locales/uk.json';
import { installPluralRules } from './pluralRules';

export const resources = {
  uk: { translation: uk },
  en: { translation: en },
  de: { translation: de },
  pt: { translation: pt },
} as const;

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: (typeof resources)['uk'];
  }
}

// Before init: i18next reads the plural rules when it resolves the first plural key.
installPluralRules();

// eslint-disable-next-line import/no-named-as-default-member -- i18next's documented API
i18n.use(initReactI18next).init({
  resources,
  lng: pickLanguage(getLocales().map(locale => locale.languageCode)),
  fallbackLng: FALLBACK_LANGUAGE,
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
