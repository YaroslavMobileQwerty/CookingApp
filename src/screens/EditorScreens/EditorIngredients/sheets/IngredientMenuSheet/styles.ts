import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s16,
  },
  options: {
    gap: theme.space.s4,
  },
  preview: {
    gap: theme.space.s6,
  },
}));

export default styles;
