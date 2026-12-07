import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';

import { reportError } from '~/shared/services/crashReporting';
import { getNotificationsPermission } from '~/shared/services/notifications';
import { registerDevicePush } from '~/shared/services/push';
import { useAuthStore } from '~/shared/store/auth';

// Pushes about people reach a signed-in person who allowed notifications (I5 «Сповіщення»). The
// token goes to the server on sign-in, on a language change and when the app comes back (the
// permission may have been given in the system settings meanwhile). Mounted once in the root.
export const usePushRegistration = () => {
  const { i18n } = useTranslation();
  const memberId = useAuthStore(state =>
    state.user && !state.user.isAnonymous ? state.user.id : undefined,
  );
  const locale = i18n.language;

  useEffect(() => {
    if (!memberId) return undefined;
    const register = () => {
      getNotificationsPermission()
        .then(permission => {
          if (permission.status === 'granted') return registerDevicePush(locale);
          return undefined;
        })
        .catch((error: unknown) => reportError(error, 'push.permission'));
    };
    register();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') register();
    });
    return () => subscription.remove();
  }, [memberId, locale]);
};
