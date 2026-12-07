import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    gap: theme.space.s16,
  },
  skeleton: {
    gap: theme.space.s8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s4,
  },
}));

export default styles;
