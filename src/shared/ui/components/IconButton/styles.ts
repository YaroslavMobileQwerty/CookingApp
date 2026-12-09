import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paperSm,
    variants: {
      size: {
        md: { width: theme.metrics.buttonMd, height: theme.metrics.buttonMd },
        sm: { width: theme.metrics.iconButtonSm, height: theme.metrics.iconButtonSm },
        xs: { width: theme.metrics.iconButtonXs, height: theme.metrics.iconButtonXs },
      },
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
      isDisabled: {
        true: { opacity: theme.opacity.disabled },
        false: {},
      },
      isOverPhoto: {
        true: { boxShadow: 'none' },
        false: {},
      },
    },
  },
}));

export default styles;
