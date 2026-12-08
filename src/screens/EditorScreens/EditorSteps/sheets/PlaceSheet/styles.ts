import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
    paddingBottom: theme.space.s16,
  },
  grid: {
    gap: theme.space.s8,
  },
  row: {
    flexDirection: 'row',
    gap: theme.space.s8,
  },
  place: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: theme.space.s4,
    paddingVertical: theme.space.s8,
    paddingHorizontal: theme.space.s4,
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
}));

export default styles;
