import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  // Sits 8 pt above the floating tab bar (its `bottom` is the same expression as the bar's).
  slot: {
    position: 'absolute',
    left: theme.space.s12,
    right: theme.space.s12,
    bottom:
      Math.max(rt.insets.bottom - theme.space.s8, theme.space.s12) +
      theme.metrics.tabBar +
      theme.space.s8,
  },
}));

export default styles;
