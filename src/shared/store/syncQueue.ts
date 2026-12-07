import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { type Changes, changesAt, combineChanges, type FieldValues } from '~/domain/sync/merge';

import { persistOptions } from './persist';

// The tables the app writes while offline (docs/02-architecture.md, «Синхронізація «спершу на
// пристрої»»).
export type SyncTable =
  | 'recipes'
  | 'recipe_snapshots'
  | 'saved_recipes'
  | 'notes'
  | 'collections'
  | 'collection_recipes'
  | 'shopping_items'
  | 'cooking_history';

// The primary key of a row: column → value.
export type RowKey = Record<string, string>;

export interface QueuedChange extends Changes {
  // `table` plus the key, so two changes of one row become one entry.
  id: string;
  table: SyncTable;
  key: RowKey;
  // Failed sends in a row; reset when a send succeeds.
  attempts: number;
}

interface PersistedQueue {
  entries: QueuedChange[];
}

interface SyncQueueState extends PersistedQueue {
  // A change made on the device: merged into the row's pending entry, or queued as a new one.
  enqueue: (table: SyncTable, key: RowKey, values: FieldValues, now: number) => void;
  // The entry reached the server (or lost every field to a newer one).
  remove: (id: string) => void;
  markAttempt: (id: string) => void;
}

export const queueEntryId = (table: SyncTable, key: RowKey): string =>
  `${table}:${Object.keys(key)
    .sort()
    .map(column => `${column}=${key[column]}`)
    .join('&')}`;

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedQueue =>
  fromVersion === VERSION && persisted && typeof persisted === 'object' && 'entries' in persisted
    ? (persisted as PersistedQueue)
    : { entries: [] };

export const useSyncQueueStore = create<SyncQueueState>()(
  persist(
    set => ({
      entries: [],
      enqueue: (table, key, values, now) =>
        set(state => {
          const id = queueEntryId(table, key);
          const changes = changesAt(values, now);
          const existing = state.entries.find(entry => entry.id === id);
          if (!existing) {
            return { entries: [...state.entries, { id, table, key, attempts: 0, ...changes }] };
          }
          const combined = combineChanges(existing, changes);
          return {
            entries: state.entries.map(entry =>
              entry.id === id
                ? { ...entry, values: combined.values, clock: combined.clock }
                : entry,
            ),
          };
        }),
      remove: id => set(state => ({ entries: state.entries.filter(entry => entry.id !== id) })),
      markAttempt: id =>
        set(state => ({
          entries: state.entries.map(entry =>
            entry.id === id ? { ...entry, attempts: entry.attempts + 1 } : entry,
          ),
        })),
    }),
    persistOptions<SyncQueueState, PersistedQueue>({
      name: 'syncQueue',
      version: VERSION,
      migrate,
      partialize: ({ entries }) => ({ entries }),
    }),
  ),
);
