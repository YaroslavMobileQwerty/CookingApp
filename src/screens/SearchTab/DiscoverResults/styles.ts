import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
    minHeight: theme.metrics.touchMin,
  },
  title: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
  },
  controls: {
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingBottom: rt.insets.bottom + theme.space.s24,
  },
  loading: {
    gap: theme.space.s12,
  },
  empty: {
    paddingTop: theme.space.s24,
  },
  generate: {
    gap: theme.space.s8,
    paddingTop: theme.space.s12,
  },
}));

export default styles;
