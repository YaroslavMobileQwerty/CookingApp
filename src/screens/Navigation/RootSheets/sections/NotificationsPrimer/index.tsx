import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { track } from '~/shared/services/analytics';
import { reportError } from '~/shared/services/crashReporting';
import {
  getNotificationsPermission,
  openAppSettings,
  requestNotificationsPermission,
} from '~/shared/services/notifications';
import { useNotificationsPrimerStore } from '~/shared/store/notificationsPrimer';
import { usePreferencesStore } from '~/shared/store/preferences';
import {
  NOTIFICATIONS_PRIMER_SHEET,
  NotificationsPrimerSheet,
} from '~/widgets/NotificationsPrimerSheet';

// The A5 sheet of the app, opened by `useNotificationsPrimer` before a cooking start.
export const NotificationsPrimer = () => {
  const { i18n } = useTranslation();
  const request = useNotificationsPrimerStore(state => state.request);
  const close = useNotificationsPrimerStore(state => state.close);
  const setBlocked = useNotificationsPrimerStore(state => state.setBlocked);
  const markShown = usePreferencesStore(state => state.markNotificationsPrimerShown);
  // Set while the person is in the system settings: the answer is checked on return.
  const isAwaitingSettingsRef = useRef(false);
  const openedAt = request?.openedAt;
  const openedDate = new Date(openedAt ?? 0);

  useEffect(() => {
    if (openedAt !== undefined) markShown(openedAt);
  }, [openedAt, markShown]);

  const finish = () => {
    const run = request?.run;
    close();
    run?.();
  };

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active' || !isAwaitingSettingsRef.current) return;
      isAwaitingSettingsRef.current = false;
      getNotificationsPermission()
        .then(permission => {
          if (permission.status === 'granted') finish();
          else setBlocked(!permission.canAskAgain);
        })
        .catch(error => reportError(error, 'notifications.recheck'));
    });
    return () => subscription.remove();
  });

  const handleEnable = async () => {
    track('notifications_primer_accepted');
    try {
      const status = await requestNotificationsPermission();
      track('notifications_permission_result', { permission_status: status });
    } catch (error) {
      reportError(error, 'notifications.request');
    }
    // After any answer the sheet closes and the cooking start goes on.
    finish();
  };

  const handleOpenSettings = () => {
    track('notifications_settings_opened', { source: NOTIFICATIONS_PRIMER_SHEET });
    isAwaitingSettingsRef.current = true;
    openAppSettings().catch(error => reportError(error, 'notifications.settings'));
  };

  const handleNotNow = () => {
    track('notifications_primer_dismissed');
    finish();
  };

  return (
    <NotificationsPrimerSheet
      isOpen={request !== null}
      isBlocked={request?.isBlocked ?? false}
      dateText={openedDate.toLocaleDateString(i18n.language, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })}
      timeText={openedDate.toLocaleTimeString(i18n.language, {
        hour: '2-digit',
        minute: '2-digit',
      })}
      onEnable={handleEnable}
      onOpenSettings={handleOpenSettings}
      onNotNow={handleNotNow}
      onDismiss={close}
    />
  );
};
