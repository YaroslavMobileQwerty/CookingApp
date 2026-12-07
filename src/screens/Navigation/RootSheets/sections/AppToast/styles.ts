import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, runtime) => ({
  // Above the tab bar, so it never covers the tabs or a primary button at the bottom edge.
  host: {
    position: 'absolute',
    left: theme.space.s20,
    right: theme.space.s20,
    bottom: runtime.insets.bottom + theme.metrics.tabBar + theme.space.s16,
  },
}));

export default styles;
