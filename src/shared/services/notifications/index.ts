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
export const registerTimerActions = (labels: { acknowledge: string; extend: string }) =>
  safely('registerTimerActions', () =>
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
// expo-notifications has no foreground service and no chronometer, so the text names each
// timer's end time instead of counting down, and the app rewrites it on every change. While the
// app sleeps, one copy for the next timer's end is scheduled under the same id: Android replaces
// a notification with the same tag, so the first timer to ring is shown as ringing.
const ONGOING_CHANNEL = 'cooking-ongoing';
const ONGOING_ID = 'ongoing';

export interface OngoingCopy {
  title: string;
  body: string;
  stepId: string;
}

const isAndroid = () => Platform.OS === 'android';

const ongoingContent = (copy: OngoingCopy): Notifications.NotificationContentInput => ({
  title: copy.title,
  body: copy.body,
  sound: false,
  sticky: true,
  autoDismiss: false,
  priority: Notifications.AndroidNotificationPriority.LOW,
  categoryIdentifier: TIMER_CATEGORY,
  data: { kind: 'ongoing', stepId: copy.stepId } satisfies CookingNotificationData,
});

// A quiet channel: the ongoing notification never rings or vibrates; the timer notifications do.
export const registerOngoingChannel = (name: string) =>
  isAndroid()
    ? safely('registerOngoingChannel', () =>
        Notifications.setNotificationChannelAsync(ONGOING_CHANNEL, {
          name,
          // eslint-disable-next-line import/namespace -- re-exported with `export *`; tsc sees it
          importance: Notifications.AndroidImportance.LOW,
          sound: null,
          vibrationPattern: null,
          enableVibrate: false,
          showBadge: false,
        }),
      )
    : Promise.resolve();

export const showOngoingTimers = (now: OngoingCopy, next: (OngoingCopy & { at: number }) | null) =>
  isAndroid()
    ? safely('showOngoing', async () => {
        await Notifications.cancelScheduledNotificationAsync(ONGOING_ID);
        await Notifications.scheduleNotificationAsync({
          identifier: ONGOING_ID,
          content: ongoingContent(now),
          trigger: { channelId: ONGOING_CHANNEL },
        });
        if (!next) return;
        await Notifications.scheduleNotificationAsync({
          identifier: ONGOING_ID,
          content: ongoingContent(next),
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: new Date(next.at),
            channelId: ONGOING_CHANNEL,
          },
        });
      })
    : Promise.resolve();

export const hideOngoingTimers = () =>
  isAndroid()
    ? safely('hideOngoing', async () => {
        await Notifications.cancelScheduledNotificationAsync(ONGOING_ID);
        await Notifications.dismissNotificationAsync(ONGOING_ID);
      })
    : Promise.resolve();

// The session closed: nothing it scheduled stays.
export const cancelAllCookingNotifications = () =>
  safely('cancelAll', async () => {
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
    return () => subscription.remove();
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
