import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  control: {
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    variants: {
      isAccent: {
        true: { borderRadius: theme.radius.full, padding: theme.space.s2 },
        false: { borderRadius: theme.radius.sm },
      },
    },
  },
  segment: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    gap: theme.space.s4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.s10,
    variants: {
      isSelected: {
        true: {},
        false: { backgroundColor: theme.colors.surface.card },
      },
      // A vertical ink divider keeps two unselected segments apart.
      hasDivider: {
        true: {
          borderLeftWidth: theme.borderWidth.regular,
          borderLeftColor: theme.colors.border.strong,
        },
        false: {},
      },
      // The pill keeps the 44 pt target: the control's padding and border sit around it.
      isAccent: {
        true: {
          height: theme.metrics.buttonMd - 2 * (theme.space.s2 + theme.borderWidth.regular),
          borderRadius: theme.radius.full,
        },
        false: { height: theme.metrics.buttonMd },
      },
    },
  },
  selectedInk: {
    backgroundColor: theme.colors.surface.inverse,
  },
  selectedAccent: {
    backgroundColor: theme.colors.surface.accent,
  },
}));

export default styles;
