import * as Linking from 'expo-linking';
import { useRootNavigationState, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { ringingTimers, runningTimers } from '~/domain/cooking/selectors';
import { timerSpec } from '~/domain/cooking/view';
import { eventTypeOf, targetOf } from '~/domain/notifications/feed';
import { keys } from '~/shared/api/keys';
import { markNotificationsRead } from '~/shared/api/people';
import { queryClient } from '~/shared/api/queryClient';
import { FEATURES } from '~/shared/config/features';
import { track } from '~/shared/services/analytics';
import { isLiveActivityUrl } from '~/shared/services/liveActivity';
import {
  type CookingNotificationData,
  registerOngoingChannel,
  registerTimerActions,
  setForegroundPresentation,
  subscribeNotificationResponses,
} from '~/shared/services/notifications';
import { selectActiveSession, useCookingSessionStore } from '~/shared/store/cookingSession';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useToastStore } from '~/shared/store/toast';

// `notification_opened.type` per kind of cooking notification.
const NOTIFICATION_TYPE = {
  timer: 'timer_done',
  reminder: 'timer_reminder',
  ongoing: 'timers_ongoing',
} as const satisfies Record<CookingNotificationData['kind'], string>;

// Everything a cooking session needs from the app around it. Mounted once in the root layout:
// - I5 switches handed to the cooking store;
// - notification actions «Готово» / «+1 хв» in the current language (F9);
// - F2 · «Запуск застосунку з незавершеною сесією»: straight into F2 where it stopped;
// - F2 · background and return (`cooking_backgrounded` / `cooking_foregrounded`);
// - F4 · a timer that starts ringing away from F2 and the home screen: a silent toast;
// - F9 · taps on notifications and their actions, and on the Live Activity (iOS);
// - a tap on a push about people opens what its I4 record opens (assumption: the same event).
// `isNavigatorMounted`: the root stack is rendered (fonts loaded). A navigation sent before that
// is lost when the stack mounts on its first route.
export const useCookingLifecycle = (isNavigatorMounted = true) => {
  const router = useRouter();
  const navigationState = useRootNavigationState();
  const isNavigationReady = Boolean(navigationState?.key) && isNavigatorMounted;
  const { t, i18n } = useTranslation();
  const cookingSettings = usePreferencesStore(state => state.cooking);
  const hasRestored = useRef(false);

  useEffect(() => {
    useCookingSessionStore.getState().setSettings(cookingSettings);
  }, [cookingSettings]);

  useEffect(() => {
    setForegroundPresentation();
  }, []);

  useEffect(() => {
    registerTimerActions({
      acknowledge: t('cooking.notification.actionDone'),
      extend: t('cooking.notification.actionExtend'),
    });
    registerOngoingChannel(t('cooking.ongoing.channel'));
  }, [t, i18n.language]);

  // Launch: the session survives a killed app; timers are recounted from their end marks.
  useEffect(() => {
    if (!isNavigationReady || hasRestored.current) return;
    hasRestored.current = true;
    const store = useCookingSessionStore.getState();
    const session = selectActiveSession(store);
    if (!session) return;
    store.reconcile('launch');
    router.navigate({ pathname: '/cook/[sessionId]', params: { sessionId: session.id } });
  }, [isNavigationReady, router]);

  // F9 · «Live Activity / Dynamic Island» · «Тап»: the router opens F2 from the activity's link;
  // this only reports the tap.
  useEffect(() => {
    const report = (url: string | null) => {
      if (!isLiveActivityUrl(url)) return;
      const session = selectActiveSession(useCookingSessionStore.getState());
      track('live_activity_opened', {
        timers_running: session ? runningTimers(session).length : 0,
      });
    };
    void Linking.getInitialURL().then(report);
    const subscription = Linking.addEventListener('url', ({ url }) => report(url));
    return () => subscription.remove();
  }, []);

  // F4 · «На іншому екрані застосунку» (decision 11.12.2026): no sound there, a toast once per
  // timer that starts ringing instead.
  useEffect(
    () =>
      useCookingSessionStore.subscribe((state, previous) => {
        if (state.rang === previous.rang || !state.session) return;
        if (state.alarmSurface !== 'other' || AppState.currentState !== 'active') return;
        const { session, recipes } = state;
        state.rang
          .filter(stepId => !previous.rang.includes(stepId))
          .forEach(stepId => {
            const label = timerSpec(session, recipes, stepId)?.label;
            if (label) useToastStore.getState().show(t('cooking.alarmToast', { label }));
          });
      }),
    [t],
  );

  useEffect(() => {
    let current = AppState.currentState;
    const subscription = AppState.addEventListener('change', next => {
      const store = useCookingSessionStore.getState();
      if (next === 'background' && current !== 'background') store.background();
      if (next === 'active' && current === 'background') store.reconcile('foreground');
      current = next;
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!isNavigationReady) return undefined;
    return subscribeNotificationResponses(({ data, push, action }) => {
      if (push) {
        // Every push of this kind is about the community, which may be off.
        if (!FEATURES.community) return;
        track('notification_item_tapped', { type: eventTypeOf(push.kind) });
        markNotificationsRead([push.notificationId])
          .then(() => queryClient.invalidateQueries({ queryKey: keys.notifications.all }))
          .catch(() => undefined);
        const target = targetOf(push);
        if (target?.screen === 'comments') {
          router.navigate({
            pathname: '/recipe/[id]/comments',
            params: target.commentId
              ? { id: target.recipeId, commentId: target.commentId }
              : { id: target.recipeId },
          });
        } else if (target?.screen === 'user') {
          router.navigate({ pathname: '/user/[id]', params: { id: target.userId } });
        } else if (target?.screen === 'photos') {
          router.navigate({
            pathname: '/recipe/[id]/photos',
            params: { id: target.recipeId, photoId: target.photoId },
          });
        } else if (target?.screen === 'recipe') {
          router.navigate({ pathname: '/recipe/[id]', params: { id: target.recipeId } });
        } else {
          router.navigate('/notifications');
        }
        return;
      }
      const store = useCookingSessionStore.getState();
      const session = selectActiveSession(store);
      if (!data || !session || !session.steps[data.stepId]) return;
      if (data.kind === 'timer' && action === 'acknowledge') {
        store.acknowledge(data.stepId, 'notification');
        return;
      }
      if (data.kind === 'timer' && action === 'extend') {
        store.extend(data.stepId);
        return;
      }
      // F9 · «Постійне сповіщення Android»: «дії ті самі, що в сповіщенні таймера», on the timer
      // it names. «Готово» on a timer that has not rung yet finishes it early (assumption).
      if (data.kind === 'ongoing' && action === 'acknowledge') {
        if (ringingTimers(session, Date.now()).includes(data.stepId)) {
          store.acknowledge(data.stepId, 'notification');
        } else {
          store.finishEarly(data.stepId);
        }
        return;
      }
      if (data.kind === 'ongoing' && action === 'extend') {
        store.extend(data.stepId);
        return;
      }
      track('notification_opened', {
        type: NOTIFICATION_TYPE[data.kind],
        step_id: data.stepId,
      });
      router.navigate({
        pathname: '/cook/[sessionId]',
        params: { sessionId: session.id, expanded: data.kind === 'reminder' ? '0' : '1' },
      });
    });
  }, [isNavigationReady, router]);
};
