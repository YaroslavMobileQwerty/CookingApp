import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    paddingLeft: theme.space.s14,
    paddingRight: theme.space.s4,
    paddingVertical: theme.space.s4,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.fill.accentTint,
  },
  dot: {
    width: theme.metrics.pathDot,
    height: theme.metrics.pathDot,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.accent,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
}));

export default styles;
