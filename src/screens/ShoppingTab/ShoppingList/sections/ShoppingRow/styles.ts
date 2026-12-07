import { StyleSheet } from 'react-native-unistyles';

export const CHECK_ICON_SIZE = 14;
export const CHECK_STROKE_WIDTH = 2.6;

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: theme.colors.background.paper,
    variants: {
      isHighlighted: {
        true: { backgroundColor: theme.colors.fill.track },
        false: {},
      },
    },
  },
  // The whole 44 pt square is the target; the circle sits in its middle.
  check: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: theme.metrics.control,
    height: theme.metrics.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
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
  body: {
    flex: 1,
    minWidth: 0,
  },
  open: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    paddingVertical: theme.space.s6,
    gap: theme.space.s2,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.space.s8,
  },
  name: {
    flexShrink: 1,
  },
  sources: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
