import Constants from 'expo-constants';

import { getConfig } from '~/shared/config/environment';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: undefined },
}));

const setExpoConfig = (expoConfig: unknown) => {
  Object.defineProperty(Constants, 'expoConfig', { value: expoConfig, configurable: true });
};

describe('getConfig', () => {
  it('reads the environment and version from the Expo config', () => {
    setExpoConfig({ version: '1.2.3', extra: { appEnv: 'production' } });

    expect(getConfig()).toEqual({ appEnv: 'production', appVersion: '1.2.3' });
  });

  it('falls back to development when the environment is missing or unknown', () => {
    setExpoConfig({ version: '1.2.3', extra: { appEnv: 'staging' } });
    expect(getConfig().appEnv).toBe('development');

    setExpoConfig(undefined);
    expect(getConfig()).toEqual({ appEnv: 'development', appVersion: '0.0.0' });
  });
});
