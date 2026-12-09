import { StyleSheet } from 'react-native-unistyles';

export const EYE_ICON_SIZE = 18;

const styles = StyleSheet.create(theme => ({
  pill: {
    height: theme.metrics.buttonMd,
    paddingHorizontal: theme.space.s14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s6,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paperSm,

    variants: {
      isOn: {
        true: {
          borderColor: theme.colors.border.accent,
          backgroundColor: theme.colors.surface.accent,
        },
        false: {},
      },
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
    },
  },
}));

export default styles;
