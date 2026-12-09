import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    paddingHorizontal: theme.space.s20,
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s4,
  },
  spacer: {
    flex: 1,
  },
  // FormScroll already keeps the page's 20 pt margins.
  content: {
    gap: theme.space.s20,
    paddingVertical: theme.space.s12,
  },
  section: {
    gap: theme.space.s4,
  },
  loading: {
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
  },
}));

export default styles;
