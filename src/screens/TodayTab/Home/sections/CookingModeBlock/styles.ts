import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
  },
  // A picture of the timers block, not controls: it takes no touches.
  sample: {
    flexDirection: 'row',
    gap: theme.space.s8,
    pointerEvents: 'none',
  },
  search: {
    minHeight: theme.metrics.field,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    paddingHorizontal: theme.space.s14,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
