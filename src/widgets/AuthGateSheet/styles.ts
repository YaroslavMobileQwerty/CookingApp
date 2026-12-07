import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // Keeps the title clear of «×» in the top right corner.
  content: {
    paddingTop: theme.space.s16,
  },
}));

export default styles;
