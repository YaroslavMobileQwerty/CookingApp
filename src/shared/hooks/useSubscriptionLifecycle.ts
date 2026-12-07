import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';

import { isCookingCounted } from '~/domain/subscription/limits';
import { isSubscriberNow, refreshSubscription } from '~/shared/services/purchases';
import { useAuthStore } from '~/shared/store/auth';
import { selectActiveSession, useCookingSessionStore } from '~/shared/store/cookingSession';
import { usePaywallGateStore } from '~/shared/store/paywallGate';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useSubscriptionStore } from '~/shared/store/subscription';

// The subscription around the app (docs/06-interactions/J-system.md, J1). Mounted once in the
// root layout:
// - the store's answer about the subscription at launch and on a new account;
// - free cookings: a session is counted once a timer runs in it or half of it is done;
// - «Після знайомства»: J1 once, at the end of the first run, before B1, without a subscription.
export const useSubscriptionLifecycle = (isNavigatorMounted = true) => {
  const router = useRouter();
  const userId = useAuthStore(state => state.user?.id);
  const hasPassedOnboarding = usePreferencesStore(state => state.hasPassedOnboarding);
  const wasOnboarding = useRef(!hasPassedOnboarding);

  useEffect(() => {
    void refreshSubscription(userId).catch(() => undefined);
  }, [userId]);

  useEffect(() => {
    const count = () => {
      const session = selectActiveSession(useCookingSessionStore.getState());
      if (session && isCookingCounted(session)) {
        useSubscriptionStore.getState().countCooking(session.id);
      }
    };
    count();
    return useCookingSessionStore.subscribe(count);
  }, []);

  useEffect(() => {
    if (!isNavigatorMounted || !hasPassedOnboarding || !wasOnboarding.current) return;
    wasOnboarding.current = false;
    const { shownOnce, markShown } = useSubscriptionStore.getState();
    if (shownOnce.includes('onboarding') || isSubscriberNow()) return;
    markShown('onboarding');
    usePaywallGateStore.getState().open('onboarding', null);
    router.push({ pathname: '/paywall', params: { trigger: 'onboarding' } });
  }, [hasPassedOnboarding, isNavigatorMounted, router]);
};
