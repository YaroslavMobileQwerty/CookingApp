import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  scroll: {
    flex: 1,
  },
  content: {
    gap: theme.space.s14,
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s16,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
  },
}));

export default styles;
