import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  control: {
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
  },
  segment: {
    flex: 1,
    minWidth: 0,
    height: theme.metrics.buttonMd,
    flexDirection: 'row',
    gap: theme.space.s4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.s10,
    variants: {
      isSelected: {
        true: { backgroundColor: theme.colors.surface.inverse },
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
    },
  },
}));

export default styles;
