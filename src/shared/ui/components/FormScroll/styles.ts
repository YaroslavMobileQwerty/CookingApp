import { Platform } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    // iOS insets the scroll view itself (automaticallyAdjustKeyboardInsets). Edge-to-edge Android
    // no longer resizes the window, so the keyboard's height is added below the content.
    paddingBottom: theme.space.s20 + (Platform.OS === 'android' ? rt.insets.ime : 0),
  },
}));

export default styles;
