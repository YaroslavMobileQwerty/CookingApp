import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  list: {
    gap: theme.space.s4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    minHeight: theme.metrics.touchMin,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  text: {
    flex: 1,
  },
}));

export default styles;
