import * as AppleAuthentication from 'expo-apple-authentication';
import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { Platform } from 'react-native';

import { getConfig } from '~/shared/config/environment';

// A4 · «Продовжити з Apple / Google» (docs/06-interactions/A-entry.md): the system window of each
// provider, which answers with an ID token. What the account does with the token is
// `shared/api/auth.ts`; this wrapper is the only place that knows the two SDKs.

export type NativeProvider = 'apple' | 'google';

export type NativeSignInResult = { type: 'token'; idToken: string } | { type: 'cancelled' };

// The build has no client for this provider yet (docs/owner-questions.md, ПЛ3), or the device
// cannot show its window (Apple off iOS, no Play services).
export class NativeSignInUnavailableError extends Error {
  constructor(provider: NativeProvider, reason: string) {
    super(`Sign-in with ${provider} is unavailable: ${reason}`);
    this.name = 'NativeSignInUnavailableError';
  }
}

const APPLE_CANCELLED = 'ERR_REQUEST_CANCELED';

const errorCodeOf = (error: unknown): string | undefined =>
  error && typeof error === 'object' && 'code' in error ? String(error.code) : undefined;

const signInWithApple = async (): Promise<NativeSignInResult> => {
  if (Platform.OS !== 'ios' || !(await AppleAuthentication.isAvailableAsync())) {
    throw new NativeSignInUnavailableError('apple', 'not on this device');
  }
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });
    if (!credential.identityToken) throw new Error('Apple returned no identity token');
    return { type: 'token', idToken: credential.identityToken };
  } catch (error) {
    if (errorCodeOf(error) === APPLE_CANCELLED) return { type: 'cancelled' };
    throw error;
  }
};

let isGoogleConfigured = false;

const configureGoogle = () => {
  if (isGoogleConfigured) return;
  const { webClientId, iosClientId } = getConfig().google ?? {};
  if (!webClientId || (Platform.OS === 'ios' && !iosClientId)) {
    throw new NativeSignInUnavailableError('google', 'no OAuth client in this build');
  }
  // The web client id makes Google put it in the token's audience, which Supabase checks.
  GoogleSignin.configure({ webClientId, ...(iosClientId ? { iosClientId } : {}) });
  isGoogleConfigured = true;
};

const signInWithGoogle = async (): Promise<NativeSignInResult> => {
  configureGoogle();
  try {
    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }
    const response = await GoogleSignin.signIn();
    if (isCancelledResponse(response)) return { type: 'cancelled' };
    const { idToken } = response.data;
    if (!idToken) throw new Error('Google returned no ID token');
    return { type: 'token', idToken };
  } catch (error) {
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) return { type: 'cancelled' };
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new NativeSignInUnavailableError('google', 'no Play services');
      }
    }
    throw error;
  }
};

export const nativeSignIn = (provider: NativeProvider): Promise<NativeSignInResult> =>
  provider === 'apple' ? signInWithApple() : signInWithGoogle();

// I5 · «Вийти»: Google remembers the chosen account; forgetting it lets the next sign-in offer
// the choice again. Apple keeps nothing on the device to forget.
export const forgetNativeSignIn = async (): Promise<void> => {
  if (!isGoogleConfigured) return;
  await GoogleSignin.signOut().catch(() => undefined);
};
