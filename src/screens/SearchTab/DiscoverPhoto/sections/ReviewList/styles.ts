import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    gap: theme.space.s20,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s24,
  },
  head: {
    gap: theme.space.s4,
  },
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  product: {
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: theme.space.s14,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.fill.accent,
    backgroundColor: theme.colors.surface.card,
  },
  add: {
    gap: theme.space.s12,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
}));

export default styles;
