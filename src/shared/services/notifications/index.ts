import notifee, {
  AndroidForegroundServiceType,
  AndroidImportance,
  AndroidStyle,
  type Event as NotifeeEvent,
  EventType,
} from '@notifee/react-native';
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import { type PushData, pushDataSchema } from '~/domain/notifications/feed';
import type { PermissionStatus } from '~/domain/notifications/primer';
import { reportError } from '~/shared/services/crashReporting';

export interface NotificationsPermission {
  status: PermissionStatus;
  // False once the system will not show its question again (iOS after the first «Don't
  // allow»): only the app's page in the system settings can change it then.
  canAskAgain: boolean;
}

// The one wrapper around expo-notifications. Scheduling timer notifications joins it in
// phase 1 (docs/10-implementation-plan.md, 1.5).
export const getNotificationsPermission = async (): Promise<NotificationsPermission> => {
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  return { status, canAskAgain };
};

// Shows the system question when it may still be shown; otherwise returns the current answer.
export const requestNotificationsPermission = async (): Promise<PermissionStatus> => {
  const { status } = await Notifications.requestPermissionsAsync();
  return status;
};

// The Expo push token of this device for the EAS project; null where there is none (a simulator,
// no permission, no network).
export const getExpoPushToken = async (projectId: string): Promise<string | null> => {
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return data;
  } catch (error) {
    reportError(error, 'notifications.pushToken');
    return null;
  }
};

// The app's own page in the system settings: notifications, and the app language on iOS 13+
// and Android 13+.
export const openAppSettings = (): Promise<void> => Linking.openSettings();

// Timer notifications (F9 · «Поза застосунком»). Every call catches its own errors: a failed
// notification never breaks cooking (.cursor/rules/cooking-engine.mdc).

export const TIMER_CATEGORY = 'cooking-timer';
export const TIMER_ACTION_ACKNOWLEDGE = 'acknowledge';
export const TIMER_ACTION_EXTEND = 'extend';

const timerId = (stepId: string) => `timer:${stepId}`;
const reminderId = (stepId: string, index: number) => `reminder:${stepId}:${index}`;

export type CookingNotificationData =
  | { kind: 'timer'; stepId: string }
  | { kind: 'reminder'; stepId: string }
  // The Android ongoing notification; its actions act on this timer.
  | { kind: 'ongoing'; stepId: string };

const safely = async (context: string, run: () => Promise<unknown>): Promise<void> => {
  try {
    await run();
  } catch (error) {
    reportError(error, `notifications.${context}`);
  }
};

// The «Готово» and «+1 хв» actions on a timer notification. Called once at launch, with the
// labels in the current language.
let actionLabels = { acknowledge: '', extend: '' };

export const registerTimerActions = (labels: { acknowledge: string; extend: string }) => {
  actionLabels = labels;
  refreshOngoing();
  return safely('registerTimerActions', () =>
    Notifications.setNotificationCategoryAsync(TIMER_CATEGORY, [
      {
        identifier: TIMER_ACTION_ACKNOWLEDGE,
        buttonTitle: labels.acknowledge,
        options: { opensAppToForeground: false },
      },
      {
        identifier: TIMER_ACTION_EXTEND,
        buttonTitle: labels.extend,
        options: { opensAppToForeground: false },
      },
    ]),
  );
};

// One local notification at `endsAt`. Scheduling again replaces the old one (same id).
export const scheduleTimerNotification = (
  stepId: string,
  endsAt: number,
  copy: { title: string; body: string },
) =>
  safely('scheduleTimer', () =>
    Notifications.scheduleNotificationAsync({
      identifier: timerId(stepId),
      content: {
        title: copy.title,
        body: copy.body,
        sound: 'default',
        categoryIdentifier: TIMER_CATEGORY,
        data: { kind: 'timer', stepId } satisfies CookingNotificationData,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(endsAt) },
    }),
  );

export const cancelTimerNotification = (stepId: string) =>
  safely('cancelTimer', async () => {
    await Notifications.cancelScheduledNotificationAsync(timerId(stepId));
    await Notifications.dismissNotificationAsync(timerId(stepId));
  });

// Reminders («помішай») from the step's start until its timer ends, at most this many.
const MAX_REMINDERS_PER_STEP = 20;

export const scheduleReminderNotifications = (
  stepId: string,
  startedAt: number,
  endsAt: number,
  reminders: readonly { everySec: number; text: string }[],
  title: string,
) =>
  safely('scheduleReminders', async () => {
    let index = 0;
    for (const reminder of reminders) {
      for (
        let at = startedAt + reminder.everySec * 1000;
        at < endsAt && index < MAX_REMINDERS_PER_STEP;
        at += reminder.everySec * 1000
      ) {
        await Notifications.scheduleNotificationAsync({
          identifier: reminderId(stepId, index),
          content: {
            title,
            body: reminder.text,
            data: { kind: 'reminder', stepId } satisfies CookingNotificationData,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at) },
        });
        index += 1;
      }
    }
  });

export const cancelReminderNotifications = (stepId: string) =>
  safely('cancelReminders', async () => {
    for (let index = 0; index < MAX_REMINDERS_PER_STEP; index += 1) {
      await Notifications.cancelScheduledNotificationAsync(reminderId(stepId, index));
    }
  });

// F9 · «Постійне сповіщення Android»: one notification that cannot be swiped away, listing the
// timers that run, with the timer actions. Android only; elsewhere these calls do nothing.
// It is a foreground service (`@notifee/react-native`, owner decision 07.12.2026, П20): Android
// keeps the app alive while timers run, and the notification counts down to the focus timer with
// the system chronometer, past zero too. The text lists each timer's end time; when the next timer
// ends, the copy for that moment replaces it (one timeout, not one per timer). The service type is
// `specialUse` (plugins/withTimerForegroundService.js).
const ONGOING_CHANNEL = 'cooking-ongoing';
const ONGOING_ID = 'ongoing';

export interface OngoingCopy {
  title: string;
  body: string;
  stepId: string;
  // The focus timer: the chronometer counts down to its end.
  endsAt: number;
}

const isAndroid = () => Platform.OS === 'android';

// The service lives as long as the ongoing notification; `hideOngoingTimers` ends it.
let endService: (() => void) | null = null;
let nextCopy: ReturnType<typeof setTimeout> | null = null;

// Called once from the app entry, before anything is shown.
export const registerOngoingService = () => {
  if (!isAndroid()) return;
  try {
    notifee.registerForegroundService(
      () =>
        new Promise<void>(resolve => {
          endService = resolve;
        }),
    );
  } catch (error) {
    reportError(error, 'notifications.registerOngoingService');
  }
};

// Android 12+ refuses to start a foreground service from the background, and the next copy is
// shown while the app is in the background. Once the service runs, a copy only updates the
// notification it already shows (same id), so the service is started from the foreground only.
const isServiceRunning = () => endService !== null;

// The copy on screen now. A session restored at launch can be shown before the button labels
// and the channel are registered; registering them shows the copy again, complete.
let shownOngoing: OngoingCopy | null = null;

const ongoingActions = () =>
  actionLabels.acknowledge && actionLabels.extend
    ? [
        { title: actionLabels.acknowledge, pressAction: { id: TIMER_ACTION_ACKNOWLEDGE } },
        { title: actionLabels.extend, pressAction: { id: TIMER_ACTION_EXTEND } },
      ]
    : [];

const displayOngoing = (copy: OngoingCopy) => {
  shownOngoing = copy;
  return notifee.displayNotification({
    id: ONGOING_ID,
    title: copy.title,
    body: copy.body,
    data: { kind: 'ongoing', stepId: copy.stepId } satisfies CookingNotificationData,
    android: {
      channelId: ONGOING_CHANNEL,
      asForegroundService: !isServiceRunning(),
      foregroundServiceTypes: [AndroidForegroundServiceType.FOREGROUND_SERVICE_TYPE_SPECIAL_USE],
      ongoing: true,
      autoCancel: false,
      onlyAlertOnce: true,
      // Past the end it keeps counting, with a minus: how long the timer has been ringing (F9).
      showChronometer: true,
      chronometerDirection: 'down',
      timestamp: copy.endsAt,
      style: { type: AndroidStyle.BIGTEXT, text: copy.body },
      pressAction: { id: 'default', launchActivity: 'default' },
      actions: ongoingActions(),
    },
  });
};

function refreshOngoing() {
  if (!isAndroid() || !shownOngoing) return;
  const copy = shownOngoing;
  void safely('refreshOngoing', () => displayOngoing(copy));
}

// A quiet channel: the ongoing notification never rings or vibrates; the timer notifications do.
export const registerOngoingChannel = (name: string) =>
  isAndroid()
    ? safely('registerOngoingChannel', () =>
        notifee
          .createChannel({
            id: ONGOING_CHANNEL,
            name,
            importance: AndroidImportance.LOW,
            vibration: false,
            badge: false,
          })
          .then(refreshOngoing),
      )
    : Promise.resolve();

export const showOngoingTimers = (now: OngoingCopy, next: (OngoingCopy & { at: number }) | null) =>
  isAndroid()
    ? safely('showOngoing', async () => {
        if (nextCopy) clearTimeout(nextCopy);
        nextCopy = null;
        await displayOngoing(now);
        if (!next) return;
        nextCopy = setTimeout(
          () => {
            nextCopy = null;
            void safely('showOngoingNext', () => displayOngoing(next));
          },
          Math.max(0, next.at - Date.now()),
        );
      })
    : Promise.resolve();

export const hideOngoingTimers = () =>
  isAndroid()
    ? safely('hideOngoing', async () => {
        if (nextCopy) clearTimeout(nextCopy);
        nextCopy = null;
        shownOngoing = null;
        await notifee.stopForegroundService();
        await notifee.cancelNotification(ONGOING_ID);
        endService?.();
        endService = null;
      })
    : Promise.resolve();

// The session closed: nothing it scheduled stays.
export const cancelAllCookingNotifications = () =>
  safely('cancelAll', async () => {
    await hideOngoingTimers();
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
  });

export interface NotificationResponse {
  data: CookingNotificationData | null;
  // A push about people (I4 kinds): where it opens.
  push: PushData | null;
  // `default` is a tap on the notification itself.
  action: 'default' | typeof TIMER_ACTION_ACKNOWLEDGE | typeof TIMER_ACTION_EXTEND;
}

const toResponse = (response: Notifications.NotificationResponse): NotificationResponse => {
  const data = response?.notification?.request?.content?.data as
    CookingNotificationData | undefined;
  const isKnown = data?.kind === 'timer' || data?.kind === 'reminder' || data?.kind === 'ongoing';
  const action =
    response.actionIdentifier === TIMER_ACTION_ACKNOWLEDGE ||
    response.actionIdentifier === TIMER_ACTION_EXTEND
      ? response.actionIdentifier
      : 'default';
  const push = pushDataSchema.safeParse(response?.notification?.request?.content?.data);
  return { data: isKnown && data ? data : null, push: push.success ? push.data : null, action };
};

// The ongoing notification (notifee) reports its taps on its own; they reach the same listeners.
const ongoingListeners = new Set<(response: NotificationResponse) => void>();
// A tap that came while nothing listened (the app was starting): handed to the first listener.
let pendingOngoing: NotificationResponse | null = null;

const fromNotifee = (event: NotifeeEvent): NotificationResponse | null => {
  if (event.type !== EventType.PRESS && event.type !== EventType.ACTION_PRESS) return null;
  const data = event.detail.notification?.data as CookingNotificationData | undefined;
  if (data?.kind !== 'ongoing' || typeof data.stepId !== 'string') return null;
  const id = event.detail.pressAction?.id;
  const action = id === TIMER_ACTION_ACKNOWLEDGE || id === TIMER_ACTION_EXTEND ? id : 'default';
  return { data, push: null, action };
};

export const handleOngoingEvent = (event: NotifeeEvent): void => {
  const response = fromNotifee(event);
  if (!response) return;
  if (ongoingListeners.size === 0) {
    pendingOngoing = response;
    return;
  }
  ongoingListeners.forEach(listener => listener(response));
};

// Called once from the app entry: taps while the app is in the background.
export const registerOngoingBackgroundEvents = () => {
  if (!isAndroid()) return;
  try {
    notifee.onBackgroundEvent(async event => handleOngoingEvent(event));
  } catch (error) {
    reportError(error, 'notifications.registerOngoingBackgroundEvents');
  }
};

const subscribeOngoing = (listener: (response: NotificationResponse) => void): (() => void) => {
  if (!isAndroid()) return () => {};
  ongoingListeners.add(listener);
  if (pendingOngoing) {
    listener(pendingOngoing);
    pendingOngoing = null;
  }
  const unsubscribe = notifee.onForegroundEvent(handleOngoingEvent);
  return () => {
    ongoingListeners.delete(listener);
    unsubscribe();
  };
};

// Taps on notifications and their actions, including the one that launched the app.
export const subscribeNotificationResponses = (
  listener: (response: NotificationResponse) => void,
): (() => void) => {
  try {
    const last = Notifications.getLastNotificationResponse();
    if (last) {
      listener(toResponse(last));
      Notifications.clearLastNotificationResponse();
    }
    const subscription = Notifications.addNotificationResponseReceivedListener(response =>
      listener(toResponse(response)),
    );
    const unsubscribeOngoing = subscribeOngoing(listener);
    return () => {
      subscription.remove();
      unsubscribeOngoing();
    };
  } catch (error) {
    reportError(error, 'notifications.subscribeResponses');
    return () => {};
  }
};

// While the app is open the timer rings inside it (F4), so the system banner stays quiet.
export const setForegroundPresentation = () => {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: false,
        shouldShowList: true,
      }),
    });
  } catch (error) {
    reportError(error, 'notifications.setForegroundPresentation');
  }
};
