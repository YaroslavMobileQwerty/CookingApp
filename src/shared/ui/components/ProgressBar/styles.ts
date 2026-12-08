import { StyleSheet } from 'react-native-unistyles';

import type { DishInk } from '~/shared/ui/styles/intent';

const styles = StyleSheet.create(theme => ({
  track: {
    alignSelf: 'stretch',
    height: theme.metrics.progressBar,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.track,
    overflow: 'hidden',
  },
  fill: (ink: DishInk) => ({
    height: '100%',
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.recipe[ink],
  }),
}));

export default styles;
