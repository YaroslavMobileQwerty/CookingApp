import type { PlanId, PlanOffer } from '~/domain/subscription/plans';

import type { Entitlement, PurchasesBackend, PurchaseResult } from './backend';

// A stand-in for the store while the RevenueCat SDK is not in the app (docs/owner-questions.md,
// ПЛ8). Development builds only: it answers with the decided US prices (J-system.md, J1) and
// «buys» at once, so J1 and every limit can be walked through. It never ships to users.

const DAY_MS = 24 * 60 * 60 * 1000;
const DELAY_MS = 600;

export const MOCK_OFFERS: PlanOffer[] = [
  { plan: 'weekly', price: 2.99, currency: 'USD', introPrice: 0.99 },
  { plan: 'annual', price: 39.99, currency: 'USD' },
];

const PERIOD_DAYS: Record<PlanId, number> = { weekly: 7, annual: 365 };

const wait = () => new Promise(resolve => setTimeout(resolve, DELAY_MS));

export const createMockBackend = (now: () => number = Date.now): PurchasesBackend => {
  // The «store account» of this run: what «Відновити покупки» finds.
  let bought: Entitlement | null = null;

  return {
    offers: async () => {
      await wait();
      return MOCK_OFFERS;
    },
    purchase: async (plan, discount) => {
      await wait();
      const paidAt = now();
      const result: PurchaseResult = {
        activeUntil: paidAt + PERIOD_DAYS[plan] * DAY_MS,
        firstPaidAt: bought?.firstPaidAt ?? paidAt,
        offerType:
          discount === 'winback'
            ? 'winback'
            : plan === 'weekly' && bought === null
              ? 'intro'
              : null,
      };
      bought = { activeUntil: result.activeUntil, firstPaidAt: result.firstPaidAt };
      return result;
    },
    restore: async () => {
      await wait();
      return bought ?? { activeUntil: null };
    },
    current: async () => null,
    lastActiveUntil: async () => null,
    identify: async () => undefined,
  };
};
