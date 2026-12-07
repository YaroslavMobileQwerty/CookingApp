import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // Over the bell's top right, inside the 44 pt button.
  dot: {
    position: 'absolute',
    top: theme.space.s10,
    right: theme.space.s10,
  },
}));

export default styles;
