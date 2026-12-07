import { StyleSheet } from 'react-native-unistyles';

import type { DishInk } from '~/shared/ui/styles/intent';

const styles = StyleSheet.create(theme => ({
  chip: {
    flex: 1,
    minHeight: theme.metrics.timerChip,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s6,
    paddingLeft: theme.space.s4,
    paddingRight: theme.space.s8,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
  },
  ringing: (ink: DishInk) => ({
    backgroundColor: theme.colors.recipe[ink],
  }),
  pressed: {
    opacity: theme.opacity.pressed,
  },
  done: {
    width: theme.metrics.timerChipRing,
    height: theme.metrics.timerChipRing,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lines: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
}));

export default styles;
