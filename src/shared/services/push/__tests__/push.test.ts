import { forgetPushToken, registerPushToken } from '~/shared/api/people';
import { getConfig } from '~/shared/config/environment';
import { getExpoPushToken } from '~/shared/services/notifications';
import { forgetDevicePush, registerDevicePush } from '~/shared/services/push';

jest.mock('~/shared/api/people', () => ({
  registerPushToken: jest.fn(),
  forgetPushToken: jest.fn(),
}));
jest.mock('~/shared/config/environment', () => ({ getConfig: jest.fn() }));
jest.mock('~/shared/services/notifications', () => ({ getExpoPushToken: jest.fn() }));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

describe('push', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getConfig).mockReturnValue({
      appEnv: 'development',
      appVersion: '1.0.0',
      easProjectId: 'eas-1',
    });
    jest.mocked(getExpoPushToken).mockResolvedValue('ExponentPushToken[abc]');
    jest.mocked(registerPushToken).mockResolvedValue();
    jest.mocked(forgetPushToken).mockResolvedValue();
  });

  it('registers the token with the language', async () => {
    await registerDevicePush('de');

    expect(getExpoPushToken).toHaveBeenCalledWith('eas-1');
    expect(registerPushToken).toHaveBeenCalledWith('ExponentPushToken[abc]', 'ios', 'de');
  });

  it('does nothing without an EAS project', async () => {
    jest.mocked(getConfig).mockReturnValue({ appEnv: 'development', appVersion: '1.0.0' });

    await registerDevicePush('uk');

    expect(getExpoPushToken).not.toHaveBeenCalled();
    expect(registerPushToken).not.toHaveBeenCalled();
  });

  it('forgets the registered token once', async () => {
    await registerDevicePush('uk');

    await forgetDevicePush();
    await forgetDevicePush();

    expect(forgetPushToken).toHaveBeenCalledTimes(1);
    expect(forgetPushToken).toHaveBeenCalledWith('ExponentPushToken[abc]');
  });
});
