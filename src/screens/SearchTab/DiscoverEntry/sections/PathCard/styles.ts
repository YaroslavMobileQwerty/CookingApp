import { StyleSheet } from 'react-native-unistyles';

import type { PathInk } from './types';

const styles = StyleSheet.create(theme => {
  const tints = {
    first: theme.colors.fill.recipeFirstTint,
    second: theme.colors.fill.recipeSecondTint,
    third: theme.colors.fill.recipeThirdTint,
  };
  const shadows = {
    first: theme.shadows.recipeFirst,
    second: theme.shadows.recipeSecond,
    third: theme.shadows.recipeThird,
  };
  return {
    card: (ink: PathInk) => ({
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space.s12,
      minHeight: theme.metrics.discoverPathCard,
      padding: theme.space.s16,
      borderWidth: theme.borderWidth.regular,
      borderColor: theme.colors.recipe[ink],
      borderRadius: theme.radius.md,
      backgroundColor: tints[ink],
      boxShadow: shadows[ink],
    }),
    pressed: {
      opacity: theme.opacity.pressed,
    },
    text: {
      flex: 1,
      minWidth: 0,
      gap: theme.space.s6,
    },
    start: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space.s6,
      paddingTop: theme.space.s4,
    },
    art: {
      width: theme.metrics.discoverPathArt,
      height: theme.metrics.discoverPathArt,
    },
  };
});

export default styles;
