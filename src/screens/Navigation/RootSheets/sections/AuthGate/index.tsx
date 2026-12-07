import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { track } from '~/shared/services/analytics';
import { useAuthGateStore } from '~/shared/store/authGate';
import { AuthGateSheet } from '~/widgets/AuthGateSheet';

// The one A4 sheet of the app, opened by `useAuthGate` from any screen.
export const AuthGate = () => {
  const { t } = useTranslation();
  const request = useAuthGateStore(state => state.request);
  const close = useAuthGateStore(state => state.close);
  const action = request?.action;

  useEffect(() => {
    if (action) track('auth_gate_shown', { action });
  }, [action, request]);

  const handleSucceeded = () => {
    close();
    request?.run();
  };

  const handleDismiss = () => {
    if (action) track('auth_gate_dismissed', { action });
    close();
  };

  return (
    <AuthGateSheet
      isOpen={request !== null}
      reason={action ? t(`authGate.reasons.${action}`) : ''}
      onSucceeded={handleSucceeded}
      onDismiss={handleDismiss}
      onTrack={track}
    />
  );
};
