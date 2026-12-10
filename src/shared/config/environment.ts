import Constants from 'expo-constants';

export type AppEnv = 'development' | 'production';

export interface AppConfig {
  appEnv: AppEnv;
  appVersion: string;
  // Absent until the build has a Supabase project (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY).
  supabase?: { url: string; publishableKey: string };
  // The EAS project, which Expo push tokens belong to. Absent in a build without one.
  easProjectId?: string;
  // A4 · Google: the web client id (Supabase checks tokens against it) and the iOS one.
  google?: { webClientId?: string; iosClientId?: string };
  // RevenueCat public SDK keys: one per store, and the Test Store for development builds.
  revenueCat?: { ios?: string; android?: string; testStore?: string };
  // The app's number in App Store Connect (APP_STORE_ID), for the App Store link.
  appStoreId?: string;
  // The Android package, which the Google Play link names.
  androidPackage?: string;
}

const nonEmpty = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

// An object of optional strings, or nothing when none of them is set.
const anySet = <T extends Record<string, string | undefined>>(values: T): T | undefined =>
  Object.values(values).some(Boolean) ? values : undefined;

const parseAppEnv = (value: unknown): AppEnv =>
  value === 'production' ? 'production' : 'development';

// The only place that reads `Constants.expoConfig` and `process.env`; the rest of the app
// calls `getConfig()`.
export const getConfig = (): AppConfig => {
  const expoConfig = Constants.expoConfig;
  const extra: Record<string, unknown> = expoConfig?.extra ?? {};

  const eas = extra.eas as { projectId?: unknown } | undefined;
  const supabaseUrl = nonEmpty(extra.supabaseUrl);
  const supabasePublishableKey = nonEmpty(extra.supabasePublishableKey);

  return {
    appEnv: parseAppEnv(extra.appEnv),
    appVersion: expoConfig?.version ?? '0.0.0',
    supabase:
      supabaseUrl && supabasePublishableKey
        ? { url: supabaseUrl, publishableKey: supabasePublishableKey }
        : undefined,
    easProjectId: nonEmpty(eas?.projectId),
    google: anySet({
      webClientId: nonEmpty(extra.googleWebClientId),
      iosClientId: nonEmpty(extra.googleIosClientId),
    }),
    revenueCat: anySet({
      ios: nonEmpty(extra.revenueCatIosKey),
      android: nonEmpty(extra.revenueCatAndroidKey),
      testStore: nonEmpty(extra.revenueCatTestStoreKey),
    }),
    appStoreId: nonEmpty(extra.appStoreId),
    androidPackage: nonEmpty(expoConfig?.android?.package),
  };
};
