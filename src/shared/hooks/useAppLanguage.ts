import { getLocales } from 'expo-localization';
import { useEffect } from 'react';

import i18n from '~/shared/i18n';
import { type Language, pickLanguage } from '~/shared/i18n/languages';
import { usePreferencesStore } from '~/shared/store/preferences';

// I5 · «Мова»: the app takes the phone's language on the first launch only and records it; after
// that it keeps the language picked in the settings, whatever the phone's is. Runs from the root
// layout.
export const useAppLanguage = (): void => {
  useEffect(() => {
    const { language, setLanguage } = usePreferencesStore.getState();
    const current = language ?? pickLanguage(getLocales().map(locale => locale.languageCode));
    if (language === null) setLanguage(current);
    if (i18n.language !== current) void i18n.changeLanguage(current);
  }, []);
};

// A language picked in the «Мова» sheet: kept on the device and applied at once.
export const changeAppLanguage = (language: Language): void => {
  usePreferencesStore.getState().setLanguage(language);
  void i18n.changeLanguage(language);
};
