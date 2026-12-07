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

  it('gives the Supabase project only when both values are set', () => {
    setExpoConfig({
      version: '1.2.3',
      extra: {
        supabaseUrl: 'https://example.supabase.co',
        supabasePublishableKey: 'sb_publishable_x',
      },
    });
    expect(getConfig().supabase).toEqual({
      url: 'https://example.supabase.co',
      publishableKey: 'sb_publishable_x',
    });

    setExpoConfig({ version: '1.2.3', extra: { supabaseUrl: 'https://example.supabase.co' } });
    expect(getConfig().supabase).toBeUndefined();

    setExpoConfig({ version: '1.2.3', extra: { supabaseUrl: ' ', supabasePublishableKey: '' } });
    expect(getConfig().supabase).toBeUndefined();
  });

  it('gives the Google client ids and RevenueCat keys only when set', () => {
    setExpoConfig({
      version: '1.2.3',
      extra: { googleWebClientId: 'web.apps', revenueCatTestStoreKey: 'test_x' },
    });
    expect(getConfig().google).toEqual({ webClientId: 'web.apps' });
    expect(getConfig().revenueCat).toEqual({ testStore: 'test_x' });

    setExpoConfig({ version: '1.2.3', extra: {} });
    expect(getConfig().google).toBeUndefined();
    expect(getConfig().revenueCat).toBeUndefined();
  });
});
