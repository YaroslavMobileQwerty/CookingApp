import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  top: {
    gap: theme.space.s8,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s12,
  },
  add: {
    gap: theme.space.s6,
  },
  timeline: {
    paddingVertical: theme.space.s12,
  },
  parallel: {
    gap: theme.space.s8,
    paddingTop: theme.space.s20,
  },
  footer: {
    gap: theme.space.s4,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
