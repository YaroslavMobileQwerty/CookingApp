import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useAppFonts } from '~/shared/hooks/useAppFonts';
import '~/shared/i18n';

const RootLayout = () => {
  const isReady = useAppFonts();

  if (!isReady) {
    return null;
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
};

export default RootLayout;
