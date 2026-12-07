import { StyleSheet } from 'react-native-unistyles';

import type { DishInk } from '~/shared/ui/styles/intent';

const styles = StyleSheet.create(theme => ({
  block: {
    gap: theme.space.s8,
  },
  card: {
    gap: theme.space.s10,
  },
  stars: {
    flexDirection: 'row',
    gap: theme.space.s2,
  },
  star: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
    minHeight: theme.metrics.touchMin,
  },
  note: (ink: DishInk) => ({
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    paddingVertical: theme.space.s6,
    borderBottomWidth: theme.borderWidth.regular,
    borderBottomColor: theme.colors.recipe[ink],
  }),
}));

export default styles;
