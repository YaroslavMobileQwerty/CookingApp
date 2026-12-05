import type { ConfigContext, ExpoConfig } from 'expo/config';

type AppEnv = 'development' | 'production';

const APP_ENV: AppEnv = process.env.APP_ENV === 'production' ? 'production' : 'development';

// TODO: the store name and bundle identifier are still placeholders. Replace them before the
// first store build (docs/10-implementation-plan.md, «До старту»).
const BUNDLE_ID = 'com.cookingapp.app';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'CookingApp',
  slug: 'cooking-app',
  scheme: 'cookingapp',
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  icon: './assets/images/icon.png',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: false,
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundColor: '#FFFFFF',
    },
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-font',
    'expo-localization',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#FFFFFF',
      },
    ],
    'react-native-edge-to-edge',
  ],
  extra: {
    appEnv: APP_ENV,
  },
});
