import { Linking, Platform } from 'react-native';

import type { PlanId, PlanOffer } from '~/domain/subscription/plans';
import { isSubscribed } from '~/domain/subscription/triggers';
import { getConfig } from '~/shared/config/environment';
import { useSubscriptionStore } from '~/shared/store/subscription';

import { PurchaseError, type PurchaseResult, type PurchasesBackend } from './backend';
import { createMockBackend } from './mock';
import { createRevenueCatBackend, revenueCatKey } from './revenueCat';

// J1 purchases (docs/06-interactions/J-system.md): offers, buying, restoring. Every answer from
// the store lands in the subscription store, which the limits read.

export { PurchaseError, type PurchaseFailure } from './backend';

const unavailable = (): Promise<never> => Promise.reject(new PurchaseError('unavailable'));

// A release build without a RevenueCat key sells nothing: J1 shows its error state.
const noPurchases: PurchasesBackend = {
  offers: unavailable,
  purchase: unavailable,
  restore: unavailable,
  current: async () => null,
  identify: async () => undefined,
};

let backend: PurchasesBackend | null = null;

// The RevenueCat SDK when the build has a key (the Test Store in development); without one, the
// stand-in in development and nothing in a release build.
const getBackend = (): PurchasesBackend => {
  if (backend) return backend;
  const { appEnv, revenueCat } = getConfig();
  const key = revenueCatKey(appEnv, revenueCat);
  backend = key
    ? createRevenueCatBackend(key)
    : appEnv === 'development'
      ? createMockBackend()
      : noPurchases;
  return backend;
};

// Tests swap the backend.
export const setPurchasesBackend = (next: PurchasesBackend | null): void => {
  backend = next;
};

export const loadPlanOffers = (): Promise<PlanOffer[]> => getBackend().offers();

export const buyPlan = async (plan: PlanId): Promise<PurchaseResult> => {
  const result = await getBackend().purchase(plan);
  useSubscriptionStore.getState().setEntitlement(result.activeUntil, result.firstPaidAt);
  return result;
};

// «Відновити покупки»: true when a running subscription was found.
export const restorePurchases = async (now: number): Promise<boolean> => {
  const found = await getBackend().restore();
  useSubscriptionStore.getState().setEntitlement(found.activeUntil, found.firstPaidAt);
  return isSubscribed(found.activeUntil, now);
};

// At launch: take the store's answer when it has one; the device's copy stays otherwise.
export const refreshSubscription = async (userId: string | undefined): Promise<void> => {
  const current = getBackend();
  if (userId) await current.identify(userId);
  const entitlement = await current.current();
  if (entitlement) {
    useSubscriptionStore
      .getState()
      .setEntitlement(entitlement.activeUntil, entitlement.firstPaidAt);
  }
};

// Whether the subscription runs right now; for handlers, not for rendering.
export const isSubscriberNow = (): boolean =>
  isSubscribed(useSubscriptionStore.getState().activeUntil, Date.now());

// The store's own subscription management (I5 «Підписка» for a subscriber, assumption): cancelling
// or changing the plan happens there, never in the app.
const MANAGE_SUBSCRIPTIONS_URL = Platform.select({
  ios: 'https://apps.apple.com/account/subscriptions',
  default: 'https://play.google.com/store/account/subscriptions',
});

export const openSubscriptionManagement = (): Promise<void> =>
  Linking.openURL(MANAGE_SUBSCRIPTIONS_URL);
