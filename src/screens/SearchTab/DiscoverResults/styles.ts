import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  top: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s12,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  // «2 порції ⌄»: opens the servings sheet.
  servings: {
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s6,
    paddingHorizontal: theme.space.s14,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.space.s20,
    paddingBottom: rt.insets.bottom + theme.space.s24,
  },
  loading: {
    gap: theme.space.s12,
  },
  empty: {
    paddingTop: theme.space.s24,
  },
}));

export default styles;
