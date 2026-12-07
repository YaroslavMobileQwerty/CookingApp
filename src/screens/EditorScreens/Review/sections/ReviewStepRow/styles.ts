import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    gap: theme.space.s6,
    paddingVertical: theme.space.s12,
    borderBottomWidth: theme.borderWidth.hairline,
    borderBottomColor: theme.colors.border.rule,
  },
  values: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s6,
  },
  value: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    paddingHorizontal: theme.space.s10,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.rule,
    variants: {
      isHighlighted: {
        true: { borderColor: theme.colors.border.accent },
        false: {},
      },
    },
  },
}));

export default styles;
