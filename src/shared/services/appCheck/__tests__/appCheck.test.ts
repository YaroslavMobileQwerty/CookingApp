import { getToken, initializeAppCheck } from '@react-native-firebase/app-check';

import { getAppCheckToken, startAppCheck } from '~/shared/services/appCheck';

describe('App Check on the device', () => {
  it('gives no token before it starts, so the call goes without one', async () => {
    await expect(getAppCheckToken()).resolves.toBeNull();
  });

  it('starts with the debug provider in a development build and hands out its token', async () => {
    startAppCheck();

    expect(initializeAppCheck).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        provider: {
          providerOptions: { android: { provider: 'debug' }, apple: { provider: 'debug' } },
        },
      }),
    );
    await expect(getAppCheckToken()).resolves.toBe('app-check-token');
  });

  it('answers null when the token cannot be had', async () => {
    startAppCheck();
    jest.mocked(getToken).mockRejectedValueOnce(new Error('attestation failed'));

    await expect(getAppCheckToken()).resolves.toBeNull();
  });
});
