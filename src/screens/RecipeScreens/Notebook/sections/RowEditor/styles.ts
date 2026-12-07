import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  editor: {
    gap: theme.space.s8,
    paddingLeft: theme.space.s20,
  },
  quantity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
  },
  amount: {
    flex: 1,
  },
  unit: {
    minHeight: theme.metrics.touchMin,
    minWidth: theme.metrics.touchMin,
    justifyContent: 'center',
  },
  buttons: {
    flexDirection: 'row',
    gap: theme.space.s8,
  },
}));

export default styles;
