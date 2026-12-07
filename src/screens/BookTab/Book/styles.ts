import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  header: {
    gap: theme.space.s4,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
    paddingBottom: theme.space.s12,
  },
  scroll: {
    flex: 1,
  },
  // The tab bar and the mini panel float over the list, which scrolls under them.
  content: {
    paddingHorizontal: theme.space.s20,
    paddingBottom:
      rt.insets.bottom + theme.metrics.tabBar + theme.metrics.miniPanel + theme.space.s24,
  },
  loading: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
  },
  tools: {
    gap: theme.space.s12,
    paddingBottom: theme.space.s8,
  },
  empty: {
    paddingVertical: theme.space.s24,
  },
  history: {
    paddingTop: theme.space.s12,
  },
}));

export default styles;
