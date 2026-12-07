import { StyleSheet } from 'react-native-unistyles';

export const LEADING_ICON_SIZE = 20;

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    minHeight: theme.metrics.listItem,
    paddingVertical: theme.space.s8,
    variants: {
      hasDivider: {
        true: {
          borderTopWidth: theme.borderWidth.hairline,
          borderTopColor: theme.colors.border.rule,
        },
        false: {},
      },
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
    },
  },
  leading: {
    width: theme.metrics.control,
    alignItems: 'center',
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
}));

export default styles;
