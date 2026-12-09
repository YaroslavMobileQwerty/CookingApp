import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  tag: {
    justifyContent: 'center',
    height: theme.metrics.tag,
    paddingHorizontal: theme.space.s8,
    borderRadius: theme.radius.md,
    variants: {
      background: {
        first: { backgroundColor: theme.colors.recipe.first },
        second: { backgroundColor: theme.colors.recipe.second },
        third: { backgroundColor: theme.colors.recipe.third },
        none: { backgroundColor: theme.colors.recipe.none },
        success: { backgroundColor: theme.colors.fill.success },
        soft: { backgroundColor: theme.colors.fill.accentSoft },
      },
    },
  },
}));

export default styles;
