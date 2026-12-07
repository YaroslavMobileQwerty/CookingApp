import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  chips: {
    flex: 1,
  },
  chipsContent: {
    gap: theme.space.s8,
  },
}));

export default styles;
