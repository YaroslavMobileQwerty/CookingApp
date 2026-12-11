import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    minHeight: theme.metrics.photoThumb + theme.space.s16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    paddingVertical: theme.space.s8,
  },
  divider: {
    borderTopWidth: theme.borderWidth.hairline,
    borderTopColor: theme.colors.border.rule,
  },
  open: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  thumb: {
    width: theme.metrics.photoThumb,
    height: theme.metrics.photoThumb,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.track,
  },
  lines: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.s2,
  },
  tag: {
    alignSelf: 'flex-start',
    paddingTop: theme.space.s2,
  },
  // A row with everything at home keeps the cart's place, so the texts line up.
  cartPlace: {
    width: theme.metrics.touchMin,
  },
  cart: {
    width: theme.metrics.buttonMd,
    height: theme.metrics.buttonMd,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paperSm,
  },
  cartAdded: {
    borderColor: theme.colors.fill.accent,
    backgroundColor: theme.colors.fill.accent,
  },
}));

export default styles;
