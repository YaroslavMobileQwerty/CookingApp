import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
    paddingBottom: theme.space.s16,
  },
  waiting: {
    alignItems: 'center',
    gap: theme.space.s12,
    paddingTop: theme.space.s24,
    paddingBottom: theme.space.s16,
  },
  waitingButton: {
    alignSelf: 'stretch',
    paddingTop: theme.space.s12,
  },
  choices: {
    gap: theme.space.s4,
  },
  actions: {
    gap: theme.space.s8,
    paddingTop: theme.space.s8,
  },
}));

export default styles;
