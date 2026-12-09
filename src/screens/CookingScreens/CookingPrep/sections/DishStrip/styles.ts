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
    maxWidth: '100%',
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: theme.space.s16,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.recipe[ink],
  }),
  dishAlone: {
    paddingRight: theme.space.s16,
  },
  title: {
    flexShrink: 1,
  },
  // The 44 pt target of «×»: the chip's own height and width.
  remove: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
