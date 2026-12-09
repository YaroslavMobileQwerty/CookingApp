import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import {
  type CookingSettingKey,
  type CookingSettings,
  DEFAULT_COOKING_SETTINGS,
} from '~/domain/cooking/settings';
import type { ProcessGroup } from '~/domain/cooking/process';
import { EMPTY_TASTES, type Tastes } from '~/domain/tastes/tastes';
import type { Language } from '~/shared/i18n/languages';

import { persistOptions } from './persist';

interface PersistedPreferences {
  cooking: CookingSettings;
  tastes: Tastes;
  // A1 is shown at launch until onboarding (A2) is passed or skipped.
  hasPassedOnboarding: boolean;
  // When A5 · Дозвіл на сповіщення was last shown, for its 7-day repeat.
  notificationsPrimerShownAt: number | null;
  // The language of the app (I5 · «Мова»): the phone's, recorded on the first launch, then the
  // one picked in the settings. `null` until the first launch records it.
  language: Language | null;
}

interface PreferencesState extends PersistedPreferences {
  setTastes: (tastes: Tastes) => void;
  setCookingSetting: (key: CookingSettingKey, value: boolean) => void;
  setProcessSound: (group: ProcessGroup, value: boolean) => void;
  markOnboardingPassed: () => void;
  markNotificationsPrimerShown: (at: number) => void;
  setLanguage: (language: Language) => void;
  // Signing out leaves a new empty account on the device: its answers start over. Onboarding
  // stays passed, since the person has already seen it.
  resetForNewAccount: () => void;
}

const VERSION = 1;

const INITIAL: PersistedPreferences = {
  cooking: DEFAULT_COOKING_SETTINGS,
  tastes: EMPTY_TASTES,
  hasPassedOnboarding: false,
  notificationsPrimerShownAt: null,
  language: null,
};

// Version 1 is the first persisted shape; anything older or unreadable starts over. Fields added
// later within version 1 take their defaults: `merge` runs the same step on every start, since
// zustand calls `migrate` only when the version changes.
const migrate = (persisted: unknown, fromVersion: number): PersistedPreferences => {
  if (fromVersion === VERSION && persisted && typeof persisted === 'object') {
    // `lastLanguage`: the language the app last ran in, from when it followed the phone's.
    const { lastLanguage, ...stored } = persisted as Partial<PersistedPreferences> & {
      lastLanguage?: Language | null;
    };
    return {
      ...INITIAL,
      ...stored,
      language: stored.language ?? lastLanguage ?? null,
      cooking: {
        ...DEFAULT_COOKING_SETTINGS,
        ...stored.cooking,
        processSounds: {
          ...DEFAULT_COOKING_SETTINGS.processSounds,
          ...stored.cooking?.processSounds,
        },
      },
    };
  }
  return INITIAL;
};

// Tastes and the entry flags, kept on the device. Tastes sync with the account once the
// Supabase project exists (`user_preferences`).
export const usePreferencesStore = create<PreferencesState>()(
  persist(
    set => ({
      ...INITIAL,
      setTastes: tastes => set({ tastes }),
      setCookingSetting: (key, value) =>
        set(state => ({ cooking: { ...state.cooking, [key]: value } })),
      setProcessSound: (group, value) =>
        set(state => ({
          cooking: {
            ...state.cooking,
            processSounds: { ...state.cooking.processSounds, [group]: value },
          },
        })),
      markOnboardingPassed: () => set({ hasPassedOnboarding: true }),
      markNotificationsPrimerShown: at => set({ notificationsPrimerShownAt: at }),
      setLanguage: language => set({ language }),
      resetForNewAccount: () => set({ tastes: EMPTY_TASTES, notificationsPrimerShownAt: null }),
    }),
    persistOptions<PreferencesState, PersistedPreferences>({
      name: 'preferences',
      version: VERSION,
      migrate,
      merge: (persisted, current) => ({ ...current, ...migrate(persisted, VERSION) }),
      partialize: ({
        cooking,
        tastes,
        hasPassedOnboarding,
        notificationsPrimerShownAt,
        language,
      }) => ({
        cooking,
        tastes,
        hasPassedOnboarding,
        notificationsPrimerShownAt,
        language,
      }),
    }),
  ),
);
