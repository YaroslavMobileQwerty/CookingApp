import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistOptions } from './persist';

// F7 · «Готово» (docs/06-interactions/F-cooking.md): how many times this device asked the store
// for its rating dialog. The rule itself is `shouldAskForReview`.

interface PersistedStoreReview {
  askedCount: number;
}

interface StoreReviewState extends PersistedStoreReview {
  markAsked: () => void;
}

const VERSION = 1;

const EMPTY: PersistedStoreReview = { askedCount: 0 };

const migrate = (persisted: unknown, fromVersion: number): PersistedStoreReview =>
  fromVersion === VERSION && persisted && typeof persisted === 'object'
    ? { ...EMPTY, ...(persisted as Partial<PersistedStoreReview>) }
    : EMPTY;

export const useStoreReviewStore = create<StoreReviewState>()(
  persist(
    set => ({
      ...EMPTY,
      markAsked: () => set(state => ({ askedCount: state.askedCount + 1 })),
    }),
    persistOptions<StoreReviewState, PersistedStoreReview>({
      name: 'storeReview',
      version: VERSION,
      migrate,
      partialize: ({ askedCount }) => ({ askedCount }),
    }),
  ),
);
