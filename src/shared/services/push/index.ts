import { Platform } from 'react-native';

import { forgetPushToken, registerPushToken } from '~/shared/api/people';
import { getConfig } from '~/shared/config/environment';
import { reportError } from '~/shared/services/crashReporting';
import { getExpoPushToken } from '~/shared/services/notifications';

// Pushes about people (plan 4.3): this device's Expo token on the server, with the language the
// push words are written in. One token per device; it follows whoever is signed in.

let registered: string | null = null;

// A signed-in person with the system permission. Without an EAS project there is no token.
export const registerDevicePush = async (locale: string): Promise<void> => {
  const projectId = getConfig().easProjectId;
  if (!projectId || (Platform.OS !== 'ios' && Platform.OS !== 'android')) return;
  const token = await getExpoPushToken(projectId);
  if (!token) return;
  try {
    await registerPushToken(token, Platform.OS, locale);
    registered = token;
  } catch (error) {
    reportError(error, 'push.register');
  }
};

// «Вийти»: while the account is still signed in, so its pushes stop reaching this device.
export const forgetDevicePush = async (): Promise<void> => {
  const token = registered;
  if (!token) return;
  registered = null;
  try {
    await forgetPushToken(token);
  } catch (error) {
    reportError(error, 'push.forget');
  }
};
