import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s12,
  },
  // Keeps the step name centred when there is no «Назад».
  spacer: {
    width: theme.metrics.touchMin,
  },
}));

export default styles;
