import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
    paddingBottom: theme.space.s16,
  },
  title: {
    paddingRight: theme.metrics.sheetTitleInset,
  },
}));

export default styles;
