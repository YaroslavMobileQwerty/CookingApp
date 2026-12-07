import { StyleSheet } from 'react-native-unistyles';

export const CHECK_ICON_SIZE = 14;
export const CHECK_STROKE_WIDTH = 2.6;

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    minHeight: theme.metrics.touchMin,
    variants: {
      isDisabled: {
        true: { opacity: theme.opacity.disabled },
        false: {},
      },
    },
  },
  box: {
    width: theme.metrics.control,
    height: theme.metrics.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
    variants: {
      isChecked: {
        true: { backgroundColor: theme.colors.fill.accent },
        false: {
          borderWidth: theme.borderWidth.regular,
          borderColor: theme.colors.border.strong,
          backgroundColor: theme.colors.surface.card,
        },
      },
    },
  },
  label: {
    flex: 1,
  },
}));

export default styles;
