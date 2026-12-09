import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    minHeight: theme.metrics.touchMin,
    variants: {
      hasDivider: {
        true: {
          borderTopWidth: theme.borderWidth.hairline,
          borderTopColor: theme.colors.border.rule,
        },
        false: {},
      },
    },
  },
  open: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    paddingVertical: theme.space.s6,
  },
  thumb: {
    width: theme.metrics.photoThumbSm,
    height: theme.metrics.photoThumbSm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.track,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  // A 44 pt target around the 32 pt circle.
  add: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    width: theme.metrics.iconButtonSm,
    height: theme.metrics.iconButtonSm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.accent,
    variants: {
      isAdded: {
        true: { backgroundColor: theme.colors.fill.accent },
        false: {},
      },
    },
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
