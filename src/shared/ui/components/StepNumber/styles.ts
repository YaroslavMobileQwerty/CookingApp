import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  circle: {
    width: theme.metrics.control,
    height: theme.metrics.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    variants: {
      isActive: {
        true: { borderColor: theme.colors.fill.accent, backgroundColor: theme.colors.fill.accent },
        false: {},
      },
    },
  },
}));

export default styles;
