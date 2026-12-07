import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistOptions } from './persist';

// B1 · «Продовжити»: recipes opened lately, newest first, up to six. «×» takes a card off the
// strip; the recipe itself stays. Drafts join the strip with the editor (phase 2).
export const MAX_RECENT = 6;

interface PersistedRecent {
  ids: string[];
}

interface RecentState extends PersistedRecent {
  open: (recipeId: string) => void;
  remove: (recipeId: string) => void;
}

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedRecent =>
  fromVersion === VERSION && persisted && typeof persisted === 'object'
    ? { ids: [], ...(persisted as Partial<PersistedRecent>) }
    : { ids: [] };

export const useRecentRecipesStore = create<RecentState>()(
  persist(
    set => ({
      ids: [],
      open: recipeId =>
        set(state => ({
          ids: [recipeId, ...state.ids.filter(id => id !== recipeId)].slice(0, MAX_RECENT),
        })),
      remove: recipeId => set(state => ({ ids: state.ids.filter(id => id !== recipeId) })),
    }),
    persistOptions<RecentState, PersistedRecent>({
      name: 'recentRecipes',
      version: VERSION,
      migrate,
      partialize: ({ ids }) => ({ ids }),
    }),
  ),
);
