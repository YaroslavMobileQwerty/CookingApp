import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    gap: theme.space.s12,
  },
  buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  path: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s6,
  },
  dot: {
    width: theme.metrics.pathDot,
    height: theme.metrics.pathDot,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.accent,
  },
  titles: {
    gap: theme.space.s4,
  },
}));

export default styles;
