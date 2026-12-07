import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    gap: theme.space.s8,
  },
  loading: {
    gap: theme.space.s12,
    paddingVertical: theme.space.s6,
  },
}));

export default styles;
