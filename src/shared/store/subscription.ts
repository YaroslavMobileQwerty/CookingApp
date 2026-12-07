import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { OneTimeTrigger } from '~/domain/subscription/triggers';

import { persistOptions } from './persist';

// J1 · Пейвол (docs/06-interactions/J-system.md): what the device knows about the subscription and
// the free plan. The subscription itself comes from the store through `services/purchases`; it is
// kept here so cooking, the book and the list check it without the network.

interface PersistedSubscription {
  // When the subscription ends (ms); null when there was none.
  activeUntil: number | null;
  firstPaidAt: number | null;
  // Cooking sessions that spent a free cooking (`isCookingCounted`).
  countedSessions: string[];
  // Paywalls shown once: after onboarding and after the first cooking.
  shownOnce: OneTimeTrigger[];
}

interface SubscriptionState extends PersistedSubscription {
  setEntitlement: (activeUntil: number | null, firstPaidAt?: number | null) => void;
  countCooking: (sessionId: string) => void;
  markShown: (trigger: OneTimeTrigger) => void;
}

const VERSION = 1;

const EMPTY: PersistedSubscription = {
  activeUntil: null,
  firstPaidAt: null,
  countedSessions: [],
  shownOnce: [],
};

const migrate = (persisted: unknown, fromVersion: number): PersistedSubscription =>
  fromVersion === VERSION && persisted && typeof persisted === 'object'
    ? { ...EMPTY, ...(persisted as Partial<PersistedSubscription>) }
    : EMPTY;

export const useSubscriptionStore = create<SubscriptionState>()(
  persist(
    set => ({
      ...EMPTY,
      setEntitlement: (activeUntil, firstPaidAt) =>
        set(state => ({
          activeUntil,
          firstPaidAt: state.firstPaidAt ?? firstPaidAt ?? null,
        })),
      countCooking: sessionId =>
        set(state =>
          state.countedSessions.includes(sessionId)
            ? state
            : { countedSessions: [...state.countedSessions, sessionId] },
        ),
      markShown: trigger =>
        set(state =>
          state.shownOnce.includes(trigger) ? state : { shownOnce: [...state.shownOnce, trigger] },
        ),
    }),
    persistOptions<SubscriptionState, PersistedSubscription>({
      name: 'subscription',
      version: VERSION,
      migrate,
      partialize: ({ activeUntil, firstPaidAt, countedSessions, shownOnce }) => ({
        activeUntil,
        firstPaidAt,
        countedSessions,
        shownOnce,
      }),
    }),
  ),
);
