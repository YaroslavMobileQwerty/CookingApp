import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { RootSheets } from '~/screens/Navigation/RootSheets';
import { queryClient } from '~/shared/api/queryClient';
import { COMMUNITY_ROUTES, FEATURES } from '~/shared/config/features';
import { useAccountStart } from '~/shared/hooks/useAccountStart';
import { useAppFonts } from '~/shared/hooks/useAppFonts';
import { useBookMedia } from '~/shared/hooks/useBookMedia';
import { useCookingLifecycle } from '~/shared/hooks/useCookingLifecycle';
import { useDeepLinkTracking } from '~/shared/hooks/useDeepLinkTracking';
import { useAppLanguage } from '~/shared/hooks/useAppLanguage';
import { useNetworkWatch } from '~/shared/hooks/useNetworkWatch';
import { usePushRegistration } from '~/shared/hooks/usePushRegistration';
import { useSubscriptionLifecycle } from '~/shared/hooks/useSubscriptionLifecycle';
import { useSync } from '~/shared/hooks/useSync';
import '~/shared/i18n';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useScreenTracking } from '~/shared/services/analytics/useScreenTracking';
import { startAppCheck } from '~/shared/services/appCheck';
import { startCrashReporting } from '~/shared/services/crashReporting';
import { cleanUpPendingPhotos } from '~/shared/services/sync/pendingPhotos';
import { BottomSheetProvider } from '~/shared/ui/components/BottomSheet';

// A deep link into a screen over the tabs (`cookingapp://recipe/<id>`) opens it with the tabs
// underneath, so «back» lands on B1.
export const unstable_settings = { anchor: '(tabs)' };

const SCREEN_OPTIONS = { headerShown: false } as const;

// Before the first render, so a crash while starting up is reported too.
startCrashReporting();
// Early, so the first AI call already has a token.
startAppCheck();
// Copies of picked photos that reached the server and that nothing points at any more.
cleanUpPendingPhotos();

const RootLayout = () => {
  const isReady = useAppFonts();
  const hasPassedOnboarding = usePreferencesStore(state => state.hasPassedOnboarding);
  useScreenTracking(
    hasPassedOnboarding ? undefined : '(tabs)',
    FEATURES.community ? undefined : COMMUNITY_ROUTES,
  );
  useAccountStart();
  useSync();
  useAppLanguage();
  useNetworkWatch();
  useBookMedia();
  usePushRegistration();
  useDeepLinkTracking();
  useCookingLifecycle(isReady);
  useSubscriptionLifecycle(isReady);

  if (!isReady) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BottomSheetProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={SCREEN_OPTIONS}>
          {/* A1 · Привітання is the first screen until onboarding is passed or skipped: the tabs
              are not reachable before that, so no tab screen is shown or counted first. */}
          <Stack.Protected guard={hasPassedOnboarding}>
            <Stack.Screen name="(tabs)" />
          </Stack.Protected>
          <Stack.Screen name="(entry)" />
          {/* The community is off for the first release: its screens cannot be opened, by a
              link either. */}
          <Stack.Protected guard={FEATURES.community}>
            {COMMUNITY_ROUTES.map(route => (
              <Stack.Screen key={route} name={route} />
            ))}
          </Stack.Protected>
        </Stack>
        <RootSheets />
      </BottomSheetProvider>
    </QueryClientProvider>
  );
};

export default RootLayout;
