import { StyleSheet } from 'react-native-unistyles';

import type { DishInk } from '~/shared/ui/styles/intent';

const styles = StyleSheet.create(theme => ({
  strip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  dish: (ink: DishInk) => ({
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: theme.space.s12,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.recipe[ink],
  }),
  dishAlone: {
    paddingRight: theme.space.s12,
  },
  add: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    paddingHorizontal: theme.space.s12,
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderStyle: 'dashed',
    borderColor: theme.colors.border.muted,
  },
}));

export default styles;
