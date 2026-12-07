import { useCallback } from 'react';

import { canAddToShopping, canGrowBook, canStartCooking } from '~/domain/subscription/limits';
import { isSubscribed } from '~/domain/subscription/triggers';
import { usePlanLimits } from '~/shared/api/queries/planLimits';
import { bookSize } from '~/shared/services/book';
import { isSubscriberNow } from '~/shared/services/purchases';
import { listItems } from '~/shared/services/shopping';
import { useSubscriptionStore } from '~/shared/store/subscription';

import { usePaywallGate } from './usePaywallGate';

const subscribedNow = (activeUntil: number | null): boolean =>
  isSubscribed(activeUntil, Date.now());

// Whether the subscription runs, for rendering (J1 «Що дає підписка»).
export const useIsSubscriber = (): boolean =>
  subscribedNow(useSubscriptionStore(state => state.activeUntil));

// The free plan's limits in front of an action (docs/06-interactions/J-system.md, J1). Within the
// limit, or with a subscription, the action runs at once; past it J1 opens with the limit's
// trigger, and the action runs after a purchase.
export const useLimitGates = () => {
  const limits = usePlanLimits();
  const { openPaywall, requireSubscription } = usePaywallGate();

  // F1 «Поїхали» when both free cookings are spent.
  const guardCooking = useCallback(
    (run: () => void) => {
      const counted = useSubscriptionStore.getState().countedSessions.length;
      if (isSubscriberNow() || canStartCooking(counted, limits)) run();
      else openPaywall('cooking_limit', run);
    },
    [limits, openPaywall],
  );

  // Saving or creating a recipe past the book's limit.
  const guardBook = useCallback(
    (run: () => void) => {
      if (isSubscriberNow() || canGrowBook(bookSize(), limits)) run();
      else openPaywall('book_limit', run);
    },
    [limits, openPaywall],
  );

  // Adding the products of a second recipe to the list.
  const guardShopping = useCallback(
    (recipeIds: readonly string[], run: () => void) => {
      if (isSubscriberNow() || canAddToShopping(listItems(), recipeIds, limits)) run();
      else openPaywall('shopping_limit', run);
    },
    [limits, openPaywall],
  );

  return { guardCooking, guardBook, guardShopping, requireSubscription, openPaywall };
};
