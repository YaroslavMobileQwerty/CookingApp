import { StyleSheet } from 'react-native-unistyles';

export const CHECK_ICON_SIZE = 14;
export const CHECK_STROKE_WIDTH = 2.6;
// One round dot every 4 pt.
export const LEADER_DOT_SPACING = 4;

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    minHeight: theme.metrics.touchMin,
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
  name: {
    flexShrink: 1,
  },
  // The leader sits on the text baseline, a little below the row's middle.
  leader: {
    flex: 1,
    minWidth: theme.space.s12,
    height: theme.metrics.leaderStroke,
    marginTop: theme.space.s10,
  },
}));

export default styles;
