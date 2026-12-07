import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistOptions } from './persist';

// H1 «Збережені»: recipes of the base or of other people that the user bookmarked (D1 «Закладка»),
// with the time they were saved. The recipes themselves come from where they live; saving also
// queues the row for the server (`services/book`).

interface PersistedSaved {
  byId: Record<string, number>;
}

interface SavedRecipesState extends PersistedSaved {
  save: (recipeId: string, savedAt: number) => void;
  remove: (recipeId: string) => void;
}

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedSaved =>
  fromVersion === VERSION && persisted && typeof persisted === 'object' && 'byId' in persisted
    ? (persisted as PersistedSaved)
    : { byId: {} };

export const useSavedRecipesStore = create<SavedRecipesState>()(
  persist(
    set => ({
      byId: {},
      save: (recipeId, savedAt) => set(state => ({ byId: { ...state.byId, [recipeId]: savedAt } })),
      remove: recipeId =>
        set(state => {
          const { [recipeId]: _removed, ...rest } = state.byId;
          return { byId: rest };
        }),
    }),
    persistOptions<SavedRecipesState, PersistedSaved>({
      name: 'savedRecipes',
      version: VERSION,
      migrate,
      partialize: ({ byId }) => ({ byId }),
    }),
  ),
);
