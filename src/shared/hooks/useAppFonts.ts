import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { FONT_SOURCES } from '~/shared/ui/styles/fonts';

// Must run before the first render, or the native splash may already be gone.
SplashScreen.preventAutoHideAsync().catch(error => {
  console.warn('Splash screen could not be held', error);
});

// Keeps the splash screen up until the fonts are ready. If loading fails the app still opens,
// with the system font, rather than staying on the splash.
export const useAppFonts = (): boolean => {
  const [isLoaded, error] = useFonts(FONT_SOURCES);
  const isReady = isLoaded || error !== null;

  useEffect(() => {
    if (error) {
      // TODO: report through ~/shared/services/crashReporting once it exists (plan 0.4).
      console.error('Fonts failed to load', error);
    }
  }, [error]);

  useEffect(() => {
    if (isReady) {
      SplashScreen.hide();
    }
  }, [isReady]);

  return isReady;
};
