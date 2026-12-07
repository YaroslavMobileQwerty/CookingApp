import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  chip: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
  },
  field: {
    width: '100%',
  },
}));

export default styles;
