import { StyleSheet } from 'react-native-unistyles';

export const CHECK_ICON_SIZE = 14;
export const CHECK_STROKE_WIDTH = 2.6;

const styles = StyleSheet.create(theme => ({
  // A row of the department card: a hairline rule under each, as on the board.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.space.s2,
    borderBottomWidth: theme.borderWidth.hairline,
    borderBottomColor: theme.colors.border.rule,
    backgroundColor: theme.colors.surface.card,
    variants: {
      isHighlighted: {
        true: { backgroundColor: theme.colors.fill.track },
        false: {},
      },
    },
  },
  // The whole 44 pt square is the target; the circle sits in its middle, its left edge on the
  // card's padding.
  check: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
    marginLeft: -(theme.metrics.touchMin - theme.metrics.control) / 2,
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
    paddingLeft: theme.space.s2,
    paddingVertical: theme.space.s4,
  },
  open: {
    minHeight: theme.metrics.touchMin - 2 * theme.space.s4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  sources: {
    alignSelf: 'flex-start',
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
