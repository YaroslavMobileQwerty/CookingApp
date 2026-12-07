import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  strip: {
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
}));

export default styles;
