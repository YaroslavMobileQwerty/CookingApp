import {
  buyPlan,
  isSubscriberNow,
  refreshSubscription,
  restorePurchases,
  setPurchasesBackend,
} from '~/shared/services/purchases';
import { createMockBackend } from '~/shared/services/purchases/mock';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useSubscriptionStore } from '~/shared/store/subscription';

const DAY_MS = 24 * 60 * 60 * 1000;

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

    const pending = buyPlan('weekly');
    await jest.runAllTimersAsync();
    const result = await pending;

    expect(result).toEqual({ activeUntil: now + 7 * DAY_MS, firstPaidAt: now, isIntroOffer: true });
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

    const bought = buyPlan('annual');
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
});
