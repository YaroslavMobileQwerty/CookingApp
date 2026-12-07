import { getApp } from '@react-native-firebase/app';
import { type AppCheck, getToken, initializeAppCheck } from '@react-native-firebase/app-check';

import { reportError } from '~/shared/services/crashReporting';

// Firebase App Check (plan 5.5, owner decision 07.12.2026): AI calls carry a token that proves
// they come from this app on a real device, and the `ai` function checks it
// (supabase/functions/ai/appCheck.ts). Release builds attest with Play Integrity on Android and
// App Attest, falling back to DeviceCheck, on iOS. Development builds use the debug provider:
// its token is printed in the native log and has to be registered in the Firebase console
// (docs/release-manual-steps.md) before the server enforces the check.
//
// Nothing here throws and nothing waits long: without a token the call goes without one, and the
// server decides (it only refuses once enforcement is on).

const TOKEN_TIMEOUT_MS = 3000;

let instance: AppCheck | null = null;

// Called once at start-up.
export const startAppCheck = (): void => {
  try {
    instance = initializeAppCheck(getApp(), {
      provider: {
        providerOptions: {
          android: { provider: __DEV__ ? 'debug' : 'playIntegrity' },
          apple: { provider: __DEV__ ? 'debug' : 'appAttestWithDeviceCheckFallback' },
        },
      },
      isTokenAutoRefreshEnabled: true,
    });
  } catch (error) {
    // A build without the Firebase config files (a bare development build) has no app to check.
    reportError(error, 'appCheck.start');
    instance = null;
  }
};

// The current token, or null when App Check is not running or did not answer in time.
export const getAppCheckToken = async (): Promise<string | null> => {
  if (!instance) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>(resolve => {
    timer = setTimeout(() => resolve(null), TOKEN_TIMEOUT_MS);
  });
  try {
    const result = await Promise.race([getToken(instance, false), timeout]);
    return result?.token ?? null;
  } catch (error) {
    reportError(error, 'appCheck.token');
    return null;
  } finally {
    clearTimeout(timer);
  }
};
