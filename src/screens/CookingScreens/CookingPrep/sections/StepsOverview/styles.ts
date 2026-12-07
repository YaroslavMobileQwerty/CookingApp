import { StyleSheet } from 'react-native-unistyles';

import type { DishInk } from '~/shared/ui/styles/intent';

const styles = StyleSheet.create(theme => ({
  list: {
    gap: theme.space.s4,
  },
  row: {
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
  },
  stripe: (ink: DishInk) => ({
    alignSelf: 'stretch',
    width: theme.space.s4,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.recipe[ink],
  }),
  number: {
    minWidth: theme.space.s20,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
}));

export default styles;
