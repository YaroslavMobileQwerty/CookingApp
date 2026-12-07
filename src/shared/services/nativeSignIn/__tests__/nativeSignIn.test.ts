import * as AppleAuthentication from 'expo-apple-authentication';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { Platform } from 'react-native';

import { getConfig } from '~/shared/config/environment';

import { NativeSignInUnavailableError, forgetNativeSignIn, nativeSignIn } from '..';

jest.mock('expo-apple-authentication', () => ({
  isAvailableAsync: jest.fn(async () => true),
  signInAsync: jest.fn(),
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
}));
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(async () => true),
    signIn: jest.fn(),
    signOut: jest.fn(async () => null),
  },
  isCancelledResponse: (response: { type: string }) => response.type === 'cancelled',
  isErrorWithCode: (error: unknown) =>
    Boolean(error && typeof error === 'object' && 'code' in error),
  statusCodes: { SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED', PLAY_SERVICES_NOT_AVAILABLE: 'NO_PLAY' },
}));
jest.mock('~/shared/config/environment', () => ({ getConfig: jest.fn() }));

const apple = jest.mocked(AppleAuthentication);
const google = jest.mocked(GoogleSignin);
const setPlatform = (os: 'ios' | 'android') =>
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getConfig).mockReturnValue({
    appEnv: 'development',
    appVersion: '0.0.0',
    google: {
      webClientId: 'web.apps.googleusercontent.com',
      iosClientId: 'ios.apps.googleusercontent.com',
    },
  });
});

describe('Apple', () => {
  it('returns the identity token, or cancelled when the window is closed', async () => {
    setPlatform('ios');
    apple.signInAsync.mockResolvedValueOnce({ identityToken: 'apple-token' } as never);
    await expect(nativeSignIn('apple')).resolves.toEqual({ type: 'token', idToken: 'apple-token' });

    apple.signInAsync.mockRejectedValueOnce(
      Object.assign(new Error('x'), { code: 'ERR_REQUEST_CANCELED' }),
    );
    await expect(nativeSignIn('apple')).resolves.toEqual({ type: 'cancelled' });
  });

  it('is unavailable off iOS', async () => {
    setPlatform('android');
    await expect(nativeSignIn('apple')).rejects.toBeInstanceOf(NativeSignInUnavailableError);
  });
});

describe('Google', () => {
  it('configures with the web client id and returns the ID token', async () => {
    setPlatform('android');
    google.signIn.mockResolvedValueOnce({
      type: 'success',
      data: { idToken: 'google-token' },
    } as never);

    await expect(nativeSignIn('google')).resolves.toEqual({
      type: 'token',
      idToken: 'google-token',
    });
    expect(google.configure).toHaveBeenCalledWith({
      webClientId: 'web.apps.googleusercontent.com',
      iosClientId: 'ios.apps.googleusercontent.com',
    });
    expect(google.hasPlayServices).toHaveBeenCalled();
  });

  it('reports a closed window as cancelled, in either form', async () => {
    setPlatform('ios');
    google.signIn.mockResolvedValueOnce({ type: 'cancelled', data: null } as never);
    await expect(nativeSignIn('google')).resolves.toEqual({ type: 'cancelled' });

    google.signIn.mockRejectedValueOnce({ code: 'SIGN_IN_CANCELLED' });
    await expect(nativeSignIn('google')).resolves.toEqual({ type: 'cancelled' });
  });

  it('forgets the chosen account on sign-out', async () => {
    await forgetNativeSignIn();
    expect(google.signOut).toHaveBeenCalled();
  });
});
