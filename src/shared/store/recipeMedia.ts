import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistOptions } from './persist';

// Covers and step photos already loaded into the device's image cache: storage path → the link the
// copy is kept under. A photo is shown offline only through this link (data-offline.mdc: a seen
// cover and the step photos of a saved recipe work without the network).

interface PersistedRecipeMedia {
  byPath: Record<string, string>;
}

interface RecipeMediaState extends PersistedRecipeMedia {
  record: (entries: Record<string, string>) => void;
  forget: (paths: readonly string[]) => void;
}

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedRecipeMedia =>
  fromVersion === VERSION && persisted && typeof persisted === 'object' && 'byPath' in persisted
    ? (persisted as PersistedRecipeMedia)
    : { byPath: {} };

export const useRecipeMediaStore = create<RecipeMediaState>()(
  persist(
    set => ({
      byPath: {},
      record: entries => set(state => ({ byPath: { ...state.byPath, ...entries } })),
      forget: paths =>
        set(state => {
          const byPath = { ...state.byPath };
          paths.forEach(path => delete byPath[path]);
          return { byPath };
        }),
    }),
    persistOptions<RecipeMediaState, PersistedRecipeMedia>({
      name: 'recipeMedia',
      version: VERSION,
      migrate,
      partialize: ({ byPath }) => ({ byPath }),
    }),
  ),
);
