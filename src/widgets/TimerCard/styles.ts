import { StyleSheet } from 'react-native-unistyles';

import type { DishInk } from '~/shared/ui/styles/intent';

const styles = StyleSheet.create(theme => ({
  card: {
    flex: 1,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
  },
  // F4 · the ringing timer becomes a button in its dish's ink.
  ringing: (ink: DishInk) => ({
    backgroundColor: theme.colors.recipe[ink],
    boxShadow: theme.shadows.ink,
  }),
  content: {
    alignItems: 'center',
    gap: theme.space.s4,
    paddingTop: theme.space.s10,
    paddingBottom: theme.space.s8,
    paddingHorizontal: theme.space.s4,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  done: {
    width: theme.metrics.timerRing,
    height: theme.metrics.timerRing,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The status line keeps the clock's height, so cards in a row line up.
  status: {
    minHeight: theme.typography.timerLg.lineHeight,
    justifyContent: 'center',
  },
}));

export const ringThickness = (ring: number, inner: number) => (ring - inner) / 2;

export default styles;
