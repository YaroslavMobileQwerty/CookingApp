import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  actions: {
    gap: theme.space.s8,
    paddingTop: theme.space.s16,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
