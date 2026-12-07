import { useCallback } from 'react';

import { shouldShowPrimer } from '~/domain/notifications/primer';
import { reportError } from '~/shared/services/crashReporting';
import { getNotificationsPermission } from '~/shared/services/notifications';
import { useNotificationsPrimerStore } from '~/shared/store/notificationsPrimer';
import { usePreferencesStore } from '~/shared/store/preferences';

// Before a cooking start (F1 «Поїхали») or a first quick timer (F10 «Запустити», `isTimer`): shows
// A5 when its rule says so, otherwise starts at once.
//   const askBeforeCooking = useNotificationsPrimer();
//   askBeforeCooking(startCooking);
export const useNotificationsPrimer = ({ isTimer = false }: { isTimer?: boolean } = {}) => {
  const open = useNotificationsPrimerStore(state => state.open);
  return useCallback(
    async (run: () => void) => {
      try {
        const permission = await getNotificationsPermission();
        const lastShownAt = usePreferencesStore.getState().notificationsPrimerShownAt;
        if (
          shouldShowPrimer({ permission: permission.status, lastShownAt, now: Date.now(), isTimer })
        ) {
          open(run, permission.status === 'denied' && !permission.canAskAgain);
          return;
        }
      } catch (error) {
        // Cooking never waits on a permission check that failed.
        reportError(error, 'notifications.primer');
      }
      run();
    },
    [open, isTimer],
  );
};
