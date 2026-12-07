import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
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
