import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    flex: 1,
    justifyContent: 'center',
    gap: theme.space.s24,
    paddingHorizontal: theme.space.s24,
  },
  text: {
    alignItems: 'center',
    gap: theme.space.s8,
  },
  actions: {
    gap: theme.space.s12,
  },
}));

export default styles;
