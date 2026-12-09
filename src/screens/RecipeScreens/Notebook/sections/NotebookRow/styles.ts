import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    gap: theme.space.s4,
  },
  // The tint reaches a little past the text on both sides, so the text itself does not move.
  line: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    marginHorizontal: -theme.space.s8,
    paddingHorizontal: theme.space.s8,
    borderRadius: theme.radius.sm,

    variants: {
      isLineSelected: {
        true: { backgroundColor: theme.colors.fill.selected },
        false: {},
      },
      isNoteSelected: {
        true: {},
        false: {},
      },
    },
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  printed: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.space.s10,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  note: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    marginHorizontal: -theme.space.s8,
    paddingLeft: theme.space.s20 + theme.space.s8,
    paddingRight: theme.space.s8,
    borderRadius: theme.radius.sm,

    variants: {
      isLineSelected: {
        true: {},
        false: {},
      },
      isNoteSelected: {
        true: { backgroundColor: theme.colors.fill.selected },
        false: {},
      },
    },
  },
}));

export default styles;
