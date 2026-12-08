import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // Two equal buttons in a row (the approved board of 08.12.2026).
  root: {
    flexDirection: 'row',
    gap: theme.space.s12,
  },
  action: {
    flex: 1,
    minHeight: theme.metrics.buttonMd,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s8,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paperSm,
  },
  // At large text the words wrap rather than push the icon out.
  label: {
    flexShrink: 1,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
