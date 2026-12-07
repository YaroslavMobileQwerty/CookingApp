import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Collection } from '~/domain/book/types';

import { persistOptions } from './persist';

// The user's collections («На свята», «Швидкі вечері»), H1 and H2. Changes go through
// `services/book`, which also queues them for the server.

interface PersistedCollections {
  byId: Record<string, Collection>;
}

interface CollectionsState extends PersistedCollections {
  put: (collection: Collection) => void;
  remove: (id: string) => void;
}

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedCollections =>
  fromVersion === VERSION && persisted && typeof persisted === 'object' && 'byId' in persisted
    ? (persisted as PersistedCollections)
    : { byId: {} };

export const useCollectionsStore = create<CollectionsState>()(
  persist(
    set => ({
      byId: {},
      put: collection => set(state => ({ byId: { ...state.byId, [collection.id]: collection } })),
      remove: id =>
        set(state => {
          const { [id]: _removed, ...rest } = state.byId;
          return { byId: rest };
        }),
    }),
    persistOptions<CollectionsState, PersistedCollections>({
      name: 'collections',
      version: VERSION,
      migrate,
      partialize: ({ byId }) => ({ byId }),
    }),
  ),
);

// Oldest first: the row of collections keeps its order as new ones are added.
export const sortedCollections = (byId: Record<string, Collection>): Collection[] =>
  Object.values(byId).sort((a, b) => a.createdAt - b.createdAt);
