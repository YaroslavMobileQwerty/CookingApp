import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { FALLBACK_LANGUAGE, pickLanguage } from './languages';
import de from './locales/de.json';
import en from './locales/en.json';
import pt from './locales/pt.json';
import uk from './locales/uk.json';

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

// eslint-disable-next-line import/no-named-as-default-member -- i18next's documented API
i18n.use(initReactI18next).init({
  resources,
  lng: pickLanguage(getLocales().map(locale => locale.languageCode)),
  fallbackLng: FALLBACK_LANGUAGE,
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
