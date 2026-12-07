import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    minHeight: theme.metrics.field,
    variants: {
      isDisabled: {
        true: { opacity: theme.opacity.disabled },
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
  label: {
    flex: 1,
  },
}));

export default styles;
