import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  section: {
    gap: theme.space.s8,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s12,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
}));

export default styles;
