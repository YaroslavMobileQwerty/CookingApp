import { countWinBacks, recordWinBack } from '~/shared/api/subscriptionOffers';
import {
  buyPlan,
  loadPlanOffers,
  isSubscriberNow,
  refreshSubscription,
  restorePurchases,
  setPurchasesBackend,
} from '~/shared/services/purchases';
import type { PurchasesBackend } from '~/shared/services/purchases/backend';
import { createMockBackend } from '~/shared/services/purchases/mock';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useSubscriptionStore } from '~/shared/store/subscription';

jest.mock('~/shared/api/subscriptionOffers', () => ({
  countWinBacks: jest.fn(async () => 0),
  recordWinBack: jest.fn(async () => undefined),
}));

const DAY_MS = 24 * 60 * 60 * 1000;

// A store with a win-back offer whose last subscription ended `endedDaysAgo` days ago.
const winBackStore = (endedDaysAgo: number | null): PurchasesBackend => ({
  ...createMockBackend(),
  offers: async () => [{ plan: 'weekly', price: 4.99, currency: 'USD', winbackPrice: 0.99 }],
  purchase: async (_plan, discount) => ({
    activeUntil: Date.now() + 7 * DAY_MS,
    offerType: discount === 'winback' ? 'winback' : null,
  }),
  lastActiveUntil: async () => (endedDaysAgo === null ? null : Date.now() - endedDaysAgo * DAY_MS),
});

describe('purchases', () => {
  afterEach(flushDelayedWrites);

  beforeEach(() => {
    jest.useFakeTimers();
    useSubscriptionStore.setState({ activeUntil: null, firstPaidAt: null });
  });

  afterEach(() => {
    jest.useRealTimers();
    setPurchasesBackend(null);
  });

  it('the stand-in sells a week at the intro price and remembers the first payment', async () => {
    const now = 1_000_000;
    setPurchasesBackend(createMockBackend(() => now));

    const pending = buyPlan('weekly', 'intro');
    await jest.runAllTimersAsync();
    const result = await pending;

    expect(result).toEqual({ activeUntil: now + 7 * DAY_MS, firstPaidAt: now, offerType: 'intro' });
    expect(useSubscriptionStore.getState()).toMatchObject({
      activeUntil: now + 7 * DAY_MS,
      firstPaidAt: now,
    });
  });

  it('restores what was bought, and reports nothing found otherwise', async () => {
    setPurchasesBackend(createMockBackend(() => Date.now()));

    const empty = restorePurchases(Date.now());
    await jest.runAllTimersAsync();
    expect(await empty).toBe(false);

    const bought = buyPlan('annual', null);
    await jest.runAllTimersAsync();
    await bought;
    useSubscriptionStore.setState({ activeUntil: null });

    const found = restorePurchases(Date.now());
    await jest.runAllTimersAsync();
    expect(await found).toBe(true);
    expect(isSubscriberNow()).toBe(true);
  });

  it('keeps the device copy when the backend cannot know', async () => {
    useSubscriptionStore.setState({ activeUntil: Date.now() + DAY_MS });
    setPurchasesBackend(createMockBackend());

    await refreshSubscription('u1');

    expect(isSubscriberNow()).toBe(true);
  });

  describe('win-back', () => {
    beforeEach(() => jest.useRealTimers());

    it('is allowed 30 days after the subscription ended, while fewer than two were taken', async () => {
      setPurchasesBackend(winBackStore(31));
      await expect(loadPlanOffers()).resolves.toMatchObject({ isWinBackAllowed: true });

      jest.mocked(countWinBacks).mockResolvedValueOnce(2);
      await expect(loadPlanOffers()).resolves.toMatchObject({ isWinBackAllowed: false });
    });

    it('is not allowed too soon, without a past subscription, or when the count is unknown', async () => {
      setPurchasesBackend(winBackStore(10));
      await expect(loadPlanOffers()).resolves.toMatchObject({ isWinBackAllowed: false });

      setPurchasesBackend(winBackStore(null));
      await expect(loadPlanOffers()).resolves.toMatchObject({ isWinBackAllowed: false });

      setPurchasesBackend(winBackStore(40));
      jest.mocked(countWinBacks).mockRejectedValueOnce(new Error('offline'));
      await expect(loadPlanOffers()).resolves.toMatchObject({ isWinBackAllowed: false });
    });

    it('counts a purchase made with the win-back offer, and only that one', async () => {
      setPurchasesBackend(winBackStore(40));

      await buyPlan('weekly', null);
      expect(recordWinBack).not.toHaveBeenCalled();

      await buyPlan('weekly', 'winback');
      expect(recordWinBack).toHaveBeenCalledWith('weekly');
    });
  });
});
