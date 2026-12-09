import { StyleSheet } from 'react-native-unistyles';

// Wide enough for «Повернути як було» in one line; longer translations widen the card.
const MENU_MIN_WIDTH = 220;

// The card grows out of its corner nearest the row.
export const MENU_START_SCALE = 0.96;

const styles = StyleSheet.create(theme => ({
  host: {
    ...StyleSheet.absoluteFillObject,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  menu: {
    position: 'absolute',
    top: 0,
    right: theme.space.s24,
    minWidth: MENU_MIN_WIDTH,
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth.hairline,
    borderColor: theme.colors.border.rule,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.float,
  },
  item: {
    minHeight: theme.metrics.touchMin,
    paddingVertical: theme.space.s4,
    paddingHorizontal: theme.space.s16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s14,

    variants: {
      isFirst: {
        true: {},
        false: {
          borderTopWidth: theme.borderWidth.hairline,
          borderTopColor: theme.colors.border.rule,
        },
      },
      isPressed: {
        true: { opacity: theme.opacity.pressed },
      },
    },
  },
}));

export default styles;
