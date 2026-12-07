import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { RecipeTranslation } from '~/domain/recipe/translation';
import type { RecipeLocale } from '~/domain/recipe/types';

import { persistOptions } from './persist';

// D1 «Перекласти»: «переклад робиться один раз і зберігається». The server keeps the translation
// of a recipe it has for every reader (decided 06.12.2026, Т62; `getServerRecipe` reads it); this
// copy on the device covers recipes only the device has, and offline.

interface PersistedTranslations {
  byKey: Record<string, RecipeTranslation>;
}

interface TranslationsState extends PersistedTranslations {
  save: (translation: RecipeTranslation) => void;
}

const VERSION = 1;

export const translationKey = (recipeId: string, locale: RecipeLocale): string =>
  `${recipeId}:${locale}`;

const migrate = (persisted: unknown, fromVersion: number): PersistedTranslations =>
  fromVersion === VERSION && persisted && typeof persisted === 'object' && 'byKey' in persisted
    ? (persisted as PersistedTranslations)
    : { byKey: {} };

export const useTranslationsStore = create<TranslationsState>()(
  persist(
    set => ({
      byKey: {},
      save: translation =>
        set(state => ({
          byKey: {
            ...state.byKey,
            [translationKey(translation.recipeId, translation.locale)]: translation,
          },
        })),
    }),
    persistOptions<TranslationsState, PersistedTranslations>({
      name: 'translations',
      version: VERSION,
      migrate,
      partialize: ({ byKey }) => ({ byKey }),
    }),
  ),
);
