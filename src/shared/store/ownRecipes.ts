import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Recipe } from '~/domain/recipe/types';

import { persistOptions } from './persist';

// Recipes the user wrote, kept whole on the device (data-offline.mdc): they open and cook without
// the network. Saving also queues the recipe for the server (`services/book`).

interface PersistedOwnRecipes {
  byId: Record<string, Recipe>;
  // When each recipe came into the book (H1 «Нові спершу»). Saving it again keeps the time.
  addedAt: Record<string, number>;
}

interface OwnRecipesState extends PersistedOwnRecipes {
  save: (recipe: Recipe, now: number) => void;
  remove: (id: string) => void;
}

const VERSION = 2;

const migrate = (persisted: unknown, fromVersion: number): PersistedOwnRecipes => {
  if (!persisted || typeof persisted !== 'object' || !('byId' in persisted)) {
    return { byId: {}, addedAt: {} };
  }
  if (fromVersion === 1) return { byId: (persisted as PersistedOwnRecipes).byId, addedAt: {} };
  return fromVersion === VERSION ? (persisted as PersistedOwnRecipes) : { byId: {}, addedAt: {} };
};

export const useOwnRecipesStore = create<OwnRecipesState>()(
  persist(
    set => ({
      byId: {},
      addedAt: {},
      save: (recipe, now) =>
        set(state => ({
          byId: { ...state.byId, [recipe.id]: recipe },
          addedAt: { ...state.addedAt, [recipe.id]: state.addedAt[recipe.id] ?? now },
        })),
      remove: id =>
        set(state => {
          const { [id]: _recipe, ...byId } = state.byId;
          const { [id]: _added, ...addedAt } = state.addedAt;
          return { byId, addedAt };
        }),
    }),
    persistOptions<OwnRecipesState, PersistedOwnRecipes>({
      name: 'ownRecipes',
      version: VERSION,
      migrate,
      partialize: ({ byId, addedAt }) => ({ byId, addedAt }),
    }),
  ),
);
