import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    minHeight: theme.metrics.listItem,
    padding: theme.space.s14,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.muted,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paperSm,
    variants: {
      isSelected: {
        true: { borderColor: theme.colors.border.accent, boxShadow: theme.shadows.accent },
        false: {},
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
    backgroundColor: theme.colors.surface.card,
  },
  dot: {
    width: theme.metrics.controlDot,
    height: theme.metrics.controlDot,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.accent,
  },
  plan: {
    flex: 1,
    alignItems: 'flex-start',
    gap: theme.space.s4,
  },
  prices: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
}));

export default styles;
