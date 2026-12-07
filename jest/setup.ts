import 'react-native-gesture-handler/jestSetup';
import 'react-native-unistyles/mocks';
import '~/shared/ui/styles/unistyles';

// Reanimated 4 and worklets reach for native code on import; under Jest both use the mocks they
// ship, where animations settle on their end values at once.
jest.mock('react-native-worklets', () => jest.requireActual('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => jest.requireActual('react-native-reanimated/mock'));
// Reanimated 4.7 registers a CSS event handler on start-up, which its Jest (JS) module rejects.
jest.mock('react-native-reanimated/src/css/native', () => ({
  ...jest.requireActual('react-native-reanimated/src/css/native'),
  setCSSEventHandler: () => {},
}));

// Events go nowhere unless a test asks for them: it sets its own provider or mocks the service.
jest.mock('~/shared/services/analytics/consoleProvider', () => ({
  consoleProvider: { logEvent: () => {} },
}));

// Device SDKs with native parts that do not load under Jest. Tests that care about a call mock
// the app's own service (`~/shared/services/sound`, `haptics`, `keepAwake`) instead.
jest.mock('expo-audio', () => ({
  createAudioPlayer: () => ({
    play: jest.fn(),
    pause: jest.fn(),
    seekTo: jest.fn(() => Promise.resolve()),
    remove: jest.fn(),
    addListener: jest.fn(() => ({ remove: jest.fn() })),
    loop: false,
  }),
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('@react-native-community/netinfo', () =>
  jest.requireActual('@react-native-community/netinfo/jest/netinfo-mock.js'),
);
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(() => Promise.resolve({ granted: true })),
  launchCameraAsync: jest.fn(() =>
    Promise.resolve({ canceled: false, assets: [{ uri: 'file:///camera.jpg' }] }),
  ),
  launchImageLibraryAsync: jest.fn(() =>
    Promise.resolve({ canceled: false, assets: [{ uri: 'file:///library.jpg' }] }),
  ),
}));
// Firebase has no native module under Jest; development builds and tests never call it anyway.
jest.mock('@react-native-firebase/analytics', () => ({
  getAnalytics: jest.fn(() => ({})),
  logEvent: jest.fn(),
  setAnalyticsCollectionEnabled: jest.fn(() => Promise.resolve()),
}));
jest.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: jest.fn(() => ({})),
  log: jest.fn(),
  recordError: jest.fn(),
  setCrashlyticsCollectionEnabled: jest.fn(() => Promise.resolve(null)),
}));
jest.mock('@react-native-firebase/app', () => ({ getApp: jest.fn(() => ({})) }));
jest.mock('@react-native-firebase/app-check', () => ({
  initializeAppCheck: jest.fn(() => ({})),
  getToken: jest.fn(() => Promise.resolve({ token: 'app-check-token', expireTimeMillis: 0 })),
}));
// Sign-in and purchase SDKs have no native module under Jest. Tests of their wrappers mock them
// in detail; everywhere else the app runs on the stand-ins, so these are never called.
jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {},
  PACKAGE_TYPE: { WEEKLY: 'WEEKLY', ANNUAL: 'ANNUAL' },
  PURCHASES_ERROR_CODE: {},
}));
jest.mock('expo-apple-authentication', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(false)),
  signInAsync: jest.fn(),
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
}));
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(),
    signIn: jest.fn(),
    signOut: jest.fn(),
  },
  isCancelledResponse: jest.fn(),
  isErrorWithCode: jest.fn(),
  statusCodes: {},
}));
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(() => Promise.resolve()),
  deactivateKeepAwake: jest.fn(() => Promise.resolve()),
}));

// Gesture Handler 3's swipeable row reaches for Reanimated listeners the Reanimated mock does not
// have. Under Jest the row renders as is, with its actions laid out next to it, so tests press
// the actions directly.
jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const { createElement, Fragment } = jest.requireActual<typeof import('react')>('react');
  const Swipeable = ({
    children,
    renderRightActions,
  }: {
    children: import('react').ReactNode;
    renderRightActions?: () => import('react').ReactNode;
  }) => createElement(Fragment, null, children, renderRightActions?.());
  return { __esModule: true, default: Swipeable };
});
