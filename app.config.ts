import type { ConfigContext, ExpoConfig } from 'expo/config';

type AppEnv = 'development' | 'production';

const APP_ENV: AppEnv = process.env.APP_ENV === 'production' ? 'production' : 'development';

// The build identifier is final (decision of 06.12.2026): it cannot change once the app is in the
// stores, so it keeps the working name. The app's name is CookMore (question 9,
// docs/05-open-questions.md, closed 09.12.2026).
const BUNDLE_ID = 'com.yarapps.cookingapp';

const EAS_PROJECT_ID = '53f6313f-5619-4393-abd4-d12ec0d856cd';

// The app's Apple ID in App Store Connect (10.12.2026), for the App Store link in F7 «Поділитись».
// Public; APP_STORE_ID overrides it.
const APP_STORE_ID = process.env.APP_STORE_ID || '6843741836';

// Firebase app config: the git-ignored copies in `firebase/` locally, the EAS file variables in
// cloud builds.
const GOOGLE_SERVICES_JSON = process.env.GOOGLE_SERVICES_JSON ?? './firebase/google-services.json';
const GOOGLE_SERVICE_INFO_PLIST =
  process.env.GOOGLE_SERVICE_INFO_PLIST ?? './firebase/GoogleService-Info.plist';

// A4 · «Продовжити з Google» (docs/owner-questions.md, ПЛ3): the OAuth clients from Google Cloud.
// The iOS URL scheme is the iOS client id read backwards; the sign-in plugin refuses to build
// without it, so it is added only once the client exists.
const GOOGLE_IOS_CLIENT_ID = process.env.GOOGLE_IOS_CLIENT_ID;
const GOOGLE_IOS_URL_SCHEME = GOOGLE_IOS_CLIENT_ID
  ? `com.googleusercontent.apps.${GOOGLE_IOS_CLIENT_ID.replace('.apps.googleusercontent.com', '')}`
  : undefined;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  // The name under the icon. The slug ties the app to its EAS project and the scheme is in every
  // deep link the app has handed out, so both keep the working name.
  name: 'CookMore',
  slug: 'cookingapp',
  scheme: 'cookingapp',
  version: '1.0.0',
  // EAS Update (owner decision 09.12.2026). The runtime version is a fingerprint of the native
  // side: any change to native code, plugins or native config gives a new one, so an update only
  // reaches builds whose native code it was made for. A build's channel is set in eas.json.
  // The launch never waits for the network (`fallbackToCacheTimeout: 0`): the app starts on the
  // bundle it has, downloads a new one in the background, and runs it from the next cold start.
  runtimeVersion: { policy: 'fingerprint' },
  updates: {
    url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
    checkAutomatically: 'ON_LOAD',
    fallbackToCacheTimeout: 0,
  },
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  // Icon 7 · «Каструля на папері в кільці таймера» and splash 6 · «Сторінка зошита» from the
  // design canvas (owner's choice, 09.12.2026). Masters only: prebuild cuts every platform size.
  icon: './assets/images/icon.png',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    // iPad runs the same portrait layout. Full screen opts out of iPad multitasking, which would
    // otherwise require every orientation (App Store validation ITMS-90474).
    supportsTablet: true,
    requireFullScreen: true,
    googleServicesFile: GOOGLE_SERVICE_INFO_PLIST,
    // Only standard HTTPS: exempt from export compliance, so App Store Connect skips the question.
    config: { usesNonExemptEncryption: false },
    // A4 · «Продовжити з Apple» (iOS only).
    usesAppleSignIn: true,
  },
  android: {
    package: BUNDLE_ID,
    googleServicesFile: GOOGLE_SERVICES_JSON,
    adaptiveIcon: {
      // The ring and the pot inside the safe zone; the ruled paper behind them; the single-colour
      // layer for Android 13 themed icons.
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
      backgroundColor: '#FFFFFF',
    },
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-font',
    // The four languages the app ships, so iOS and Android offer a per-app language: I5 · «Мова»
    // opens that system setting.
    ['expo-localization', { supportedLocales: ['uk', 'en', 'de', 'pt-BR'] }],
    [
      'expo-splash-screen',
      // The pot, «CookMore» and the underline on a 320 pt square, drawn at 4×. On iOS it shows at
      // the canvas size. Android 12+ masks the splash icon to a 192 dp circle inside 288 dp, so
      // there it is smaller, to keep the underline inside the circle. The ruled paper of the
      // canvas cannot be drawn: the system splash is one image on one colour.
      {
        image: './assets/images/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: '#FFFFFF',
        ios: { imageWidth: 320 },
        android: { imageWidth: 176 },
      },
    ],
    'react-native-edge-to-edge',
    // Firebase Analytics and Crashlytics (docs/02-architecture.md). Firebase's Apple SDK comes
    // only through Swift Package Manager, which needs dynamically linked pods.
    // Collection starts off (firebase.json) and the app turns it on in production builds only, so
    // development builds send nothing. No advertising ID: no IDFA, no tracking prompt.
    '@react-native-firebase/app',
    ['@react-native-firebase/analytics', { ios: { withoutAdIdSupport: true } }],
    '@react-native-firebase/crashlytics',
    ['expo-build-properties', { ios: { useFrameworks: 'dynamic' } }],
    // Local notifications for timers (A5 asks first); push for the community comes later.
    'expo-notifications',
    // F9 · Android's ongoing timer notification: a notifee foreground service of type specialUse.
    [
      './plugins/withTimerForegroundService.js',
      {
        subtype:
          'Shows the cooking timers the user started, counting down, until they are done or the user stops cooking.',
      },
    ],
    // Timer alarms in the app (F4). No recording, so no microphone permission. Playback in the
    // background stays off until the background-timer spike (plan 1.0) decides it is needed.
    [
      'expo-audio',
      { microphonePermission: false, recordAudioAndroid: false, enableBackgroundPlayback: false },
    ],
    // F7 · «Сфотографувати страву»: the camera, or a photo from the gallery. Photos only, so no
    // microphone. The texts in the other languages are in `locales` below.
    [
      'expo-image-picker',
      {
        cameraPermission: 'Take a photo of your dish to keep it with the recipe.',
        photosPermission: 'Pick a photo of your dish to keep it with the recipe.',
        microphonePermission: false,
      },
    ],
    // C4 · Фото продуктів: a live viewfinder (owner decision 07.12.2026). Stills only, so no
    // microphone. Both plugins write the same iOS camera text; this one is the last, so it wins,
    // and it covers the dish (F7) and the products (C4).
    [
      'expo-camera',
      {
        cameraPermission: 'Take photos of your dish or of the products you have at home.',
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],
    // F9 · «Live Activity iOS»: the session's timers on the lock screen and in the Dynamic Island.
    // The layout is `src/shared/services/liveActivity/CookingActivity.ios.tsx`; a Live Activity
    // needs no `widgets` entry. The app group lets the app and the widget target share it.
    // Updates come from the app only, so no push for Live Activities.
    // The first plugin gives the widget target the fonts and the process icons the layout
    // draws with; it stands before 'expo-widgets' because mods run in reverse order.
    [
      './plugins/withLiveActivityAssets.js',
      {
        fonts: [
          './node_modules/@expo-google-fonts/literata/400Regular/Literata_400Regular.ttf',
          './node_modules/@expo-google-fonts/literata/700Bold/Literata_700Bold.ttf',
          './node_modules/@expo-google-fonts/caveat/500Medium/Caveat_500Medium.ttf',
        ],
        icons: './assets/live-activity/icons',
      },
    ],
    [
      'expo-widgets',
      {
        bundleIdentifier: `${BUNDLE_ID}.ExpoWidgetsTarget`,
        groupIdentifier: `group.${BUNDLE_ID}`,
        enablePushNotifications: false,
      },
    ],
    // AI calls carry an App Check token, so the server can tell they come from this app
    // (docs/02-architecture.md, «Захист AI-функцій»; owner decision 07.12.2026).
    '@react-native-firebase/app-check',
    'expo-apple-authentication',
    ...(GOOGLE_IOS_URL_SCHEME
      ? [
          [
            '@react-native-google-signin/google-signin',
            { iosUrlScheme: GOOGLE_IOS_URL_SCHEME },
          ] as [string, unknown],
        ]
      : []),
  ],
  // The system permission texts (iOS) in the languages the app ships. They sit under `ios` in each
  // file: top-level keys also go into Android's strings.xml per language, and release lint fails
  // on strings that have no default-locale value (ExtraTranslation).
  locales: {
    uk: './assets/locales/uk.json',
    en: './assets/locales/en.json',
    de: './assets/locales/de.json',
    'pt-BR': './assets/locales/pt-BR.json',
  },
  // Supabase project of this build: the development or the production one. Locally the values
  // come from .env.local (git-ignored); in EAS builds from the environment's variables. Only the
  // publishable key ever reaches the app.
  extra: {
    // EAS project (`eas init`, 06.12.2026).
    eas: { projectId: EAS_PROJECT_ID },
    appEnv: APP_ENV,
    supabaseUrl: process.env.SUPABASE_URL,
    supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY,
    // Public client ids and SDK keys only; none of them is a secret.
    googleWebClientId: process.env.GOOGLE_WEB_CLIENT_ID,
    googleIosClientId: GOOGLE_IOS_CLIENT_ID,
    revenueCatIosKey: process.env.REVENUECAT_IOS_KEY,
    revenueCatAndroidKey: process.env.REVENUECAT_ANDROID_KEY,
    revenueCatTestStoreKey: process.env.REVENUECAT_TEST_STORE_KEY,
    // F7 «Поділитись»: the app's number in App Store Connect, for the App Store link. Public.
    appStoreId: APP_STORE_ID,
  },
});
