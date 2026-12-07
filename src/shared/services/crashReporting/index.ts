import {
  getCrashlytics,
  log,
  recordError,
  setCrashlyticsCollectionEnabled,
} from '@react-native-firebase/crashlytics';

// The one place errors are reported. A development build prints them; release builds (preview and
// production) send them to Crashlytics. Collection is off until then (firebase.json), so a
// development build never reaches the network.
const toError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(typeof error === 'string' ? error : String(error));

// Called once at start-up: native crashes reach Crashlytics only while collection is on.
export const startCrashReporting = (): void => {
  if (__DEV__) return;
  void setCrashlyticsCollectionEnabled(getCrashlytics(), true);
};

export const reportError = (error: unknown, context: string): void => {
  if (__DEV__) {
    console.warn(`[crashReporting] ${context}`, error);
    return;
  }
  const crashlytics = getCrashlytics();
  log(crashlytics, context);
  recordError(crashlytics, toError(error), context);
};
