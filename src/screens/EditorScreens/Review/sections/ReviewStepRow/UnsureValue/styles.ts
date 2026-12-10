import { StyleSheet } from 'react-native-unistyles';

export const PEN_ICON_SIZE = 14;

const styles = StyleSheet.create(theme => ({
  // The touch target; the dashed pill inside it is smaller.
  target: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s4,
    paddingVertical: theme.space.s4,
    paddingHorizontal: theme.space.s8,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderStyle: 'dashed',
    borderColor: theme.colors.border.accent,
    backgroundColor: theme.colors.fill.accentSoft,
  },
}));

export default styles;
