import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import type { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import styles from './styles';

// Wraps the whole app once, in the root layout: sheets render above every screen, the tab bar
// included, and receive gestures.
export const BottomSheetProvider = ({ children }: { children: ReactNode }) => (
  <GestureHandlerRootView style={styles.root}>
    <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
  </GestureHandlerRootView>
);
