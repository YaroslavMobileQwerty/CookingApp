import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useAuthStore } from '~/shared/store/auth';

// Runs from the root layout: makes sure the app has an account, and retries when the app comes
// back to the foreground after a failed first attempt.
export const useAccountStart = (): void => {
  useEffect(() => {
    const { start } = useAuthStore.getState();
    void start();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active' && useAuthStore.getState().status === 'failed') void start();
    });
    return () => subscription.remove();
  }, []);
};
