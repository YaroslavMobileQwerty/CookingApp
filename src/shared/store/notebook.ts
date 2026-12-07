import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { NotebookNote } from '~/domain/notebook/types';
import type { Recipe } from '~/domain/recipe/types';

import { persistOptions } from './persist';

// E8 · what a rewritten recipe needs besides the copy itself (in `ownRecipes`): the original as it
// was when I rewrote it, and my notes on its rows (docs/02-architecture.md «Правки»). Keyed by the
// copy's id.

export interface NotebookEntry {
  parentId: string;
  snapshot: Recipe;
  notes: NotebookNote[];
}

interface PersistedNotebook {
  byRecipe: Record<string, NotebookEntry>;
}

interface NotebookState extends PersistedNotebook {
  save: (copyId: string, entry: NotebookEntry) => void;
  remove: (copyId: string) => void;
}

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedNotebook =>
  fromVersion === VERSION && persisted && typeof persisted === 'object' && 'byRecipe' in persisted
    ? (persisted as PersistedNotebook)
    : { byRecipe: {} };

export const useNotebookStore = create<NotebookState>()(
  persist(
    set => ({
      byRecipe: {},
      save: (copyId, entry) => set(state => ({ byRecipe: { ...state.byRecipe, [copyId]: entry } })),
      remove: copyId =>
        set(state => {
          const { [copyId]: _removed, ...rest } = state.byRecipe;
          return { byRecipe: rest };
        }),
    }),
    persistOptions<NotebookState, PersistedNotebook>({
      name: 'notebook',
      version: VERSION,
      migrate,
      partialize: ({ byRecipe }) => ({ byRecipe }),
    }),
  ),
);
