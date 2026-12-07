import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Recipe } from '~/domain/recipe/types';

import { persistOptions } from './persist';

// Other people's recipes opened from C1 (plan 4.2), kept whole on the device so a saved one opens,
// cooks and shows in the book without the network (data-offline.mdc). The newest are kept; a
// recipe the caller names as kept (saved, in a collection) is never dropped.
export const MAX_SERVER_RECIPES = 50;

interface PersistedServerRecipes {
  byId: Record<string, Recipe>;
  // Newest first.
  order: string[];
}

interface ServerRecipesState extends PersistedServerRecipes {
  remember: (recipe: Recipe, kept: readonly string[]) => void;
  forget: (id: string) => void;
}

const VERSION = 1;
const EMPTY: PersistedServerRecipes = { byId: {}, order: [] };

const migrate = (persisted: unknown, fromVersion: number): PersistedServerRecipes =>
  fromVersion === VERSION && persisted && typeof persisted === 'object' && 'byId' in persisted
    ? (persisted as PersistedServerRecipes)
    : EMPTY;

export const useServerRecipesStore = create<ServerRecipesState>()(
  persist(
    set => ({
      ...EMPTY,
      remember: (recipe, kept) =>
        set(state => {
          const order = [recipe.id, ...state.order.filter(id => id !== recipe.id)];
          const keep = new Set(kept);
          let loose = 0;
          const nextOrder = order.filter(id => {
            if (keep.has(id)) return true;
            loose += 1;
            return loose <= MAX_SERVER_RECIPES;
          });
          const byId: Record<string, Recipe> = {};
          nextOrder.forEach(id => {
            const item = id === recipe.id ? recipe : state.byId[id];
            if (item) byId[id] = item;
          });
          return { byId, order: nextOrder };
        }),
      forget: id =>
        set(state => {
          const { [id]: _gone, ...byId } = state.byId;
          return { byId, order: state.order.filter(item => item !== id) };
        }),
    }),
    persistOptions<ServerRecipesState, PersistedServerRecipes>({
      name: 'serverRecipes',
      version: VERSION,
      migrate,
      partialize: ({ byId, order }) => ({ byId, order }),
    }),
  ),
);
