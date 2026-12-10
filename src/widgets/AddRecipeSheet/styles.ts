import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
    paddingBottom: theme.space.s16,
  },
  title: {
    paddingRight: theme.metrics.sheetTitleInset,
  },
  // F1 · the matches among all recipes, under the book's.
  everywhere: {
    gap: theme.space.s4,
    paddingTop: theme.space.s8,
  },
}));

export default styles;
