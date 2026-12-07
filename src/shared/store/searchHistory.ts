import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistOptions } from './persist';

// C1 · «Останні запити»: up to ten, newest first, without repeats, only on the device
// (docs/06-interactions/C-search.md, «Припущення»).
export const MAX_RECENT_QUERIES = 10;

interface PersistedSearchHistory {
  queries: string[];
}

interface SearchHistoryState extends PersistedSearchHistory {
  add: (query: string) => void;
  remove: (position: number) => void;
  clear: () => void;
}

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedSearchHistory =>
  fromVersion === VERSION && persisted && typeof persisted === 'object' && 'queries' in persisted
    ? (persisted as PersistedSearchHistory)
    : { queries: [] };

const sameQuery = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

export const useSearchHistoryStore = create<SearchHistoryState>()(
  persist(
    set => ({
      queries: [],
      add: query => {
        const trimmed = query.trim();
        if (!trimmed) return;
        set(state => ({
          queries: [trimmed, ...state.queries.filter(item => !sameQuery(item, trimmed))].slice(
            0,
            MAX_RECENT_QUERIES,
          ),
        }));
      },
      remove: position =>
        set(state => ({ queries: state.queries.filter((_, index) => index !== position) })),
      clear: () => set({ queries: [] }),
    }),
    persistOptions<SearchHistoryState, PersistedSearchHistory>({
      name: 'searchHistory',
      version: VERSION,
      migrate,
      partialize: ({ queries }) => ({ queries }),
    }),
  ),
);
