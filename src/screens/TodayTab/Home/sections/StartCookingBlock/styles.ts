import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // B1 · «Почати готування»: the blue card of the approved board (08.12.2026).
  card: {
    gap: theme.space.s12,
    padding: theme.space.s16,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface.accent,
    boxShadow: theme.shadows.ink,
  },
  // The words keep clear of the icon in the corner.
  head: {
    gap: theme.space.s2,
    paddingRight: theme.metrics.homeStartIcon + theme.space.s8,
  },
  // A picture, not a control: it takes no touches.
  icon: {
    position: 'absolute',
    top: theme.space.s8,
    right: theme.space.s12,
    pointerEvents: 'none',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
  },
  pick: {
    flex: 1,
    minHeight: theme.metrics.buttonMd,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.s12,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
  },
  search: {
    width: theme.metrics.buttonMd,
    height: theme.metrics.buttonMd,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.icon.onFill,
    borderRadius: theme.radius.full,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
