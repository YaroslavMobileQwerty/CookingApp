import { StyleSheet } from 'react-native-unistyles';

import type { DishInk } from '~/shared/ui/styles/intent';

const styles = StyleSheet.create(theme => ({
  rows: {
    gap: theme.space.s10,
  },
  row: {
    gap: theme.space.s4,
  },
  lane: {
    height: theme.space.s16,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.track,
  },
  bar: (ink: DishInk, leftPct: number, widthPct: number, isDone: boolean) => ({
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: `${leftPct}%`,
    width: `${widthPct}%`,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.recipe[ink],
    opacity: isDone ? theme.opacity.disabled : 1,
  }),
}));

export default styles;
