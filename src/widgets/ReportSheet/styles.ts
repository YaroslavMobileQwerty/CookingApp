import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s16,
  },
  reasons: {
    gap: theme.space.s4,
  },
  actions: {
    gap: theme.space.s8,
    paddingTop: theme.space.s8,
  },
}));

export default styles;
