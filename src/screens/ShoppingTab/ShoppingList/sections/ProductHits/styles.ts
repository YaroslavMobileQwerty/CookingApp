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
  name: {
    flex: 1,
    minWidth: 0,
  },
  department: {
    flexShrink: 1,
  },
  plus: {
    width: theme.metrics.iconButtonSm,
    height: theme.metrics.iconButtonSm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.accent,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
