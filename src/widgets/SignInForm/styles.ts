import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  container: {
    flexGrow: 1,
  },
  intro: {
    gap: theme.space.s14,
    paddingTop: theme.space.s24,
    // A4 · the subtitle stands apart from the first sign-in button.
    paddingBottom: theme.space.s24,
  },
  methods: {
    gap: theme.space.s14,
  },
  form: {
    gap: theme.space.s12,
  },
  codeActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  bottom: {
    marginTop: 'auto',
    gap: theme.space.s8,
    paddingTop: theme.space.s24,
  },
}));

export default styles;
