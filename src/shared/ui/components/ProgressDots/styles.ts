import { StyleSheet } from 'react-native-unistyles';

import type { DishInk } from '~/shared/ui/styles/intent';

import type { DotState } from './types';

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.metrics.progressDotGap,
  },
  dot: (state: DotState, ink: DishInk) => ({
    width: state === 'active' ? theme.metrics.progressDotActiveWidth : theme.metrics.progressDot,
    height: theme.metrics.progressDot,
    borderRadius: theme.radius.full,
    ...(state === 'active' && { backgroundColor: theme.colors.recipe[ink] }),
    ...(state === 'done' && { backgroundColor: theme.colors.fill.done }),
    ...(state === 'future' && {
      borderWidth: theme.borderWidth.regular,
      borderColor: theme.colors.border.strong,
    }),
  }),
}));

export default styles;
