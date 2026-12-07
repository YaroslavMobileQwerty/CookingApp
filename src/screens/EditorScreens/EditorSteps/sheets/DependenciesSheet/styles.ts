import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s16,
  },
  options: {
    gap: theme.space.s4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  place: {
    alignItems: 'center',
    gap: theme.space.s4,
    width: theme.metrics.placeTile,
    paddingVertical: theme.space.s8,
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.rule,
    variants: {
      isSelected: {
        true: { borderColor: theme.colors.border.accent },
        false: {},
      },
    },
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.space.s12,
  },
  field: {
    flex: 1,
  },
}));

export default styles;
