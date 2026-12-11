import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // Every state but the list: the header, then the state under it.
  body: {
    flex: 1,
    gap: theme.space.s14,
    paddingHorizontal: theme.space.s20,
  },
  fill: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
