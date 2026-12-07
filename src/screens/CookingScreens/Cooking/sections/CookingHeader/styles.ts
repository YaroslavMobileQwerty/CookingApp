import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s16,
  },
  title: {
    flex: 1,
    alignItems: 'center',
  },
  spacer: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
  },
}));

export default styles;
