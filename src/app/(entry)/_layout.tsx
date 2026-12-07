import { Stack } from 'expo-router';

export const unstable_settings = { anchor: 'welcome' };

const SCREEN_OPTIONS = { headerShown: false } as const;

// A1 first: it is where a first launch lands while the tabs are protected.
const EntryLayout = () => (
  <Stack screenOptions={SCREEN_OPTIONS}>
    <Stack.Screen name="welcome" />
    <Stack.Screen name="onboarding" />
    <Stack.Screen name="tastes" />
    <Stack.Screen name="sign-in" />
  </Stack>
);

export default EntryLayout;
