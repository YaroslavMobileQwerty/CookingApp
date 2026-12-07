import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.s20,
    paddingHorizontal: theme.space.s24,
  },
}));

export default styles;
