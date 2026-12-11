import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  button: {
    minHeight: theme.metrics.buttonLg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.s12,
    marginTop: theme.space.s12,
    paddingHorizontal: theme.space.s16,
    paddingVertical: theme.space.s8,
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth.regular,
    borderStyle: 'dashed',
    borderColor: theme.colors.border.accent,
    backgroundColor: theme.colors.fill.accentTint,
  },
  label: {
    flexShrink: 1,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
