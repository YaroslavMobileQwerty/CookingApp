import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    gap: theme.space.s24,
    paddingBottom: theme.space.s24,
  },
  group: {
    gap: theme.space.s8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
}));

export default styles;
