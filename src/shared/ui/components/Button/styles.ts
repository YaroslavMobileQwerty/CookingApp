import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s16,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    variants: {
      variant: {
        primary: {
          backgroundColor: theme.colors.fill.accent,
          borderColor: theme.colors.fill.accent,
        },
        secondary: {
          backgroundColor: theme.colors.surface.card,
          borderColor: theme.colors.border.accent,
          boxShadow: theme.shadows.accent,
        },
        ghost: {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
        },
        danger: {
          backgroundColor: theme.colors.surface.card,
          borderColor: theme.colors.text.danger,
        },
      },
      size: {
        lg: { height: theme.metrics.buttonLg },
        md: { height: theme.metrics.buttonMd },
      },
      ink: {
        first: {},
        second: {},
        third: {},
        none: {},
      },
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
      isDisabled: {
        true: {},
        false: {},
      },
    },
    compoundVariants: [
      {
        variant: 'primary',
        ink: 'second',
        styles: {
          backgroundColor: theme.colors.recipe.second,
          borderColor: theme.colors.recipe.second,
        },
      },
      {
        variant: 'primary',
        ink: 'third',
        styles: {
          backgroundColor: theme.colors.recipe.third,
          borderColor: theme.colors.recipe.third,
        },
      },
      {
        variant: 'primary',
        ink: 'none',
        styles: {
          backgroundColor: theme.colors.recipe.none,
          borderColor: theme.colors.recipe.none,
        },
      },
      {
        variant: 'primary',
        ink: 'first',
        isPressed: true,
        styles: {
          opacity: 1,
          backgroundColor: theme.colors.fill.accentPressed,
          borderColor: theme.colors.fill.accentPressed,
        },
      },
      {
        variant: 'primary',
        isDisabled: true,
        styles: {
          backgroundColor: theme.colors.fill.disabled,
          borderColor: theme.colors.fill.disabled,
        },
      },
      {
        variant: 'secondary',
        isDisabled: true,
        styles: {
          borderColor: theme.colors.text.secondary,
          boxShadow: 'none',
          opacity: theme.opacity.disabled,
        },
      },
      {
        variant: 'ghost',
        isDisabled: true,
        styles: { opacity: theme.opacity.disabled },
      },
      {
        variant: 'danger',
        isDisabled: true,
        styles: { opacity: theme.opacity.disabled },
      },
    ],
  },
}));

export default styles;
