import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  footer: {
    gap: theme.space.s8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  author: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    minHeight: theme.metrics.touchMin,
  },
  like: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s4,
  },
}));

export default styles;
