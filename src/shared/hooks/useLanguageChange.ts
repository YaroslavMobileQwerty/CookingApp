import { getLocales } from 'expo-localization';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import i18n from '~/shared/i18n';
import { pickLanguage } from '~/shared/i18n/languages';
import { track } from '~/shared/services/analytics';
import { usePreferencesStore } from '~/shared/store/preferences';

// I5 · «Мова» opens the system settings, so the app learns about a new language only when it
// starts again (iOS) or comes back to the foreground (Android). Runs from the root layout:
// switches the copy and reports `setting_changed` once per change.
const checkLanguage = () => {
  const current = pickLanguage(getLocales().map(locale => locale.languageCode));
  if (i18n.language !== current) void i18n.changeLanguage(current);
  const { lastLanguage, setLastLanguage } = usePreferencesStore.getState();
  if (lastLanguage === current) return;
  // The first launch only records the language: nothing was changed.
  if (lastLanguage !== null) track('setting_changed', { key: 'language', value: current });
  setLastLanguage(current);
};

export const useLanguageChange = (): void => {
  useEffect(() => {
    checkLanguage();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') checkLanguage();
    });
    return () => subscription.remove();
  }, []);
};
