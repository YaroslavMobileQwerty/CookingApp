import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { CookingSession } from '~/domain/cooking/types';
import type { Recipe } from '~/domain/recipe/types';

import { persistOptions } from './persist';

// H3 · Історія готувань: one entry per dish of a finished session (F-cooking.md, F2 «Завершити
// готування»). Kept on the device until sync (plan 2.x) takes it over. F7 writes the rating and
// the photo into the entry.

export interface CookedPhoto {
  uri: string;
  caption: string;
  isPublic: boolean;
}

export interface HistoryEntry {
  // `${sessionId}:${recipeId}`: recording the same session twice changes nothing.
  id: string;
  sessionId: string;
  recipeId: string;
  title: string;
  servings: number;
  cookedAt: number;
  elapsedSec: number;
  rating?: number;
  photo?: CookedPhoto;
}

export interface RecordInput {
  sessionId: string;
  cookedAt: number;
  elapsedSec: number;
  dishes: { recipeId: string; title: string; servings: number }[];
}

interface PersistedHistory {
  entries: HistoryEntry[];
}

interface HistoryState extends PersistedHistory {
  record: (input: RecordInput) => void;
  rate: (entryId: string, rating: number) => void;
  attachPhoto: (entryId: string, photo: CookedPhoto) => void;
  // H3 · swipe left. Returns the entry and its place, for «Скасувати».
  remove: (entryId: string) => { entry: HistoryEntry; index: number } | null;
  restore: (entry: HistoryEntry, index: number) => void;
}

const VERSION = 1;

export const MAX_RATING = 5;

export const historyEntryId = (sessionId: string, recipeId: string) => `${sessionId}:${recipeId}`;

// One entry per dish of a closed session (F2 «Завершити готування», F6, D1 «Завершити й почати
// це» when every step was done).
export const sessionRecord = (
  closed: CookingSession,
  recipes: Record<string, Recipe>,
): RecordInput => ({
  sessionId: closed.id,
  cookedAt: closed.endedAt ?? Date.now(),
  elapsedSec: Math.round(((closed.endedAt ?? closed.startedAt) - closed.startedAt) / 1000),
  dishes: closed.recipes.map(item => ({
    recipeId: item.recipeId,
    title: recipes[item.recipeId]?.title ?? '',
    servings: item.servings,
  })),
});

const migrate = (persisted: unknown, fromVersion: number): PersistedHistory =>
  fromVersion === VERSION && persisted && typeof persisted === 'object'
    ? { entries: [], ...(persisted as Partial<PersistedHistory>) }
    : { entries: [] };

const update = (
  entries: HistoryEntry[],
  entryId: string,
  change: (entry: HistoryEntry) => HistoryEntry,
) => entries.map(entry => (entry.id === entryId ? change(entry) : entry));

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set, get) => ({
      entries: [],
      record: ({ sessionId, cookedAt, elapsedSec, dishes }) =>
        set(state => {
          const known = new Set(state.entries.map(entry => entry.id));
          const added = dishes
            .map(dish => ({
              id: historyEntryId(sessionId, dish.recipeId),
              sessionId,
              recipeId: dish.recipeId,
              title: dish.title,
              servings: dish.servings,
              cookedAt,
              elapsedSec,
            }))
            .filter(entry => !known.has(entry.id));
          // Newest first, as H3 lists them.
          return added.length > 0 ? { entries: [...added, ...state.entries] } : state;
        }),
      rate: (entryId, rating) =>
        set(state => ({
          entries: update(state.entries, entryId, entry => ({
            ...entry,
            rating: Math.min(MAX_RATING, Math.max(1, Math.round(rating))),
          })),
        })),
      attachPhoto: (entryId, photo) =>
        set(state => ({
          entries: update(state.entries, entryId, entry => ({ ...entry, photo })),
        })),
      remove: entryId => {
        const { entries } = get();
        const index = entries.findIndex(entry => entry.id === entryId);
        const entry = entries[index];
        if (!entry) return null;
        set({ entries: entries.filter(item => item.id !== entryId) });
        return { entry, index };
      },
      restore: (entry, index) =>
        set(state => {
          if (state.entries.some(item => item.id === entry.id)) return state;
          const entries = [...state.entries];
          entries.splice(Math.max(0, Math.min(index, entries.length)), 0, entry);
          return { entries };
        }),
    }),
    persistOptions<HistoryState, PersistedHistory>({
      name: 'history',
      version: VERSION,
      migrate,
      partialize: ({ entries }) => ({ entries }),
    }),
  ),
);
