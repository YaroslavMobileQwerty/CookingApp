import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
    minHeight: theme.metrics.touchMin,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  controls: {
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
  },
  // The content of the chosen tab: it slides in when the tab changes.
  pane: {
    flex: 1,
  },
  search: {
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s12,
  },
  list: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s4,
    paddingBottom: theme.space.s24,
  },
  separator: {
    height: theme.space.s16,
  },
  state: {
    flex: 1,
    paddingBottom: theme.space.s40,
  },
  loading: {
    gap: theme.space.s16,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s4,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
    paddingBottom: rt.insets.bottom + theme.space.s12,
  },
}));

export default styles;
