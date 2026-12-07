import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  handle: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    backgroundColor: theme.colors.background.paper,
  },
}));

export default styles;
