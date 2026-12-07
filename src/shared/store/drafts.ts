import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { RecipeDraft } from '~/domain/recipe/draft';

import { persistOptions } from './persist';

// Recipe drafts on the device (docs/06-interactions/E-create.md). Every editor screen reads and
// changes the draft here at once, so screens on the stack never hold a stale copy; the device
// copy is written 1 s after the last change. «Продовжити чернетку» (E1) and the «Чернетки» tab
// (H1) read from here. Drafts sync with the book in plan 2.6.

interface PersistedDrafts {
  byId: Record<string, RecipeDraft>;
}

interface DraftsState extends PersistedDrafts {
  save: (draft: RecipeDraft) => void;
  remove: (id: string) => void;
}

const VERSION = 1;
// «Чернетка зберігається на пристрої автоматично через 1 секунду після останньої зміни».
export const AUTOSAVE_DELAY_MS = 1000;

const migrate = (persisted: unknown, fromVersion: number): PersistedDrafts =>
  fromVersion === VERSION && persisted && typeof persisted === 'object' && 'byId' in persisted
    ? (persisted as PersistedDrafts)
    : { byId: {} };

export const useDraftsStore = create<DraftsState>()(
  persist(
    set => ({
      byId: {},
      save: draft => set(state => ({ byId: { ...state.byId, [draft.id]: draft } })),
      remove: id =>
        set(state => {
          const { [id]: _removed, ...rest } = state.byId;
          return { byId: rest };
        }),
    }),
    persistOptions<DraftsState, PersistedDrafts>({
      name: 'drafts',
      version: VERSION,
      writeDelayMs: AUTOSAVE_DELAY_MS,
      migrate,
      partialize: ({ byId }) => ({ byId }),
    }),
  ),
);

// Newest first, for «Продовжити чернетку».
export const selectDrafts = (state: DraftsState): RecipeDraft[] =>
  Object.values(state.byId).sort((a, b) => b.updatedAt - a.updatedAt);
