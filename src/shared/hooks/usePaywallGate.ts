import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import type { PaywallTrigger } from '~/domain/subscription/triggers';
import { isSubscriberNow } from '~/shared/services/purchases';
import { usePaywallGateStore } from '~/shared/store/paywallGate';

// Opens J1 · Пейвол for a trigger (docs/06-interactions/J-system.md, «Коли з'являється»).
//   const { openPaywall, requireSubscription } = usePaywallGate();
//   requireSubscription('ai_feature', () => generate());   // a subscriber goes straight on
//   if (!canGrowBook(size, limits)) openPaywall('book_limit', save);
// `resume` runs after a successful purchase; «×» drops it.
export const usePaywallGate = () => {
  const router = useRouter();
  const open = usePaywallGateStore(state => state.open);

  const openPaywall = useCallback(
    (trigger: PaywallTrigger, resume?: () => void) => {
      open(trigger, resume ?? null);
      router.push({ pathname: '/paywall', params: { trigger } });
    },
    [open, router],
  );

  const requireSubscription = useCallback(
    (trigger: PaywallTrigger, run: () => void) => {
      if (isSubscriberNow()) run();
      else openPaywall(trigger, run);
    },
    [openPaywall],
  );

  return { openPaywall, requireSubscription };
};
