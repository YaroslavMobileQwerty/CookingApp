import Constants from 'expo-constants';

export type AppEnv = 'development' | 'production';

export interface AppConfig {
  appEnv: AppEnv;
  appVersion: string;
}

const parseAppEnv = (value: unknown): AppEnv =>
  value === 'production' ? 'production' : 'development';

// The only place that reads `Constants.expoConfig` and `process.env`; the rest of the app
// calls `getConfig()`.
export const getConfig = (): AppConfig => {
  const expoConfig = Constants.expoConfig;
  const extra: Record<string, unknown> = expoConfig?.extra ?? {};

  return {
    appEnv: parseAppEnv(extra.appEnv),
    appVersion: expoConfig?.version ?? '0.0.0',
  };
};
