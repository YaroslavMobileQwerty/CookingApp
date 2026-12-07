import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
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
        true: {},
        false: {},
      },
    },
  },
  person: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    minHeight: theme.metrics.touchMin,
    variants: {
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
    },
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
}));

export default styles;
