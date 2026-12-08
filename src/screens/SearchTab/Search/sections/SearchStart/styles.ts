import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    gap: theme.space.s20,
  },
  block: {
    gap: theme.space.s8,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: theme.metrics.touchMin,
  },
  recent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  recentPress: {
    flex: 1,
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
