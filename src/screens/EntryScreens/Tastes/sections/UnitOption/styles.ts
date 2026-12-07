import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    minHeight: theme.metrics.field,
    paddingVertical: theme.space.s10,
    paddingHorizontal: theme.space.s14,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    backgroundColor: theme.colors.surface.card,
    variants: {
      isSelected: {
        true: { borderColor: theme.colors.border.accent, boxShadow: theme.shadows.accent },
        false: { borderColor: theme.colors.border.strong, boxShadow: theme.shadows.paperSm },
      },
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
    },
  },
  circle: {
    width: theme.metrics.control,
    height: theme.metrics.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
  },
  dot: {
    width: theme.metrics.controlDot,
    height: theme.metrics.controlDot,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.accent,
  },
  text: {
    flex: 1,
  },
}));

export default styles;
