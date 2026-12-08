import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
    paddingBottom: theme.space.s16,
  },
  actions: {
    gap: theme.space.s8,
    paddingTop: theme.space.s8,
  },
  title: {
    paddingRight: theme.metrics.sheetTitleInset,
  },
}));

export default styles;
