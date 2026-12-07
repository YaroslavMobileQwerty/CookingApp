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
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s24,
  },
  row: {
    paddingVertical: theme.space.s4,
  },
  servings: {
    alignItems: 'flex-start',
    paddingLeft: theme.metrics.control + theme.space.s10,
    paddingBottom: theme.space.s8,
  },
  message: {
    paddingTop: theme.space.s24,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
    paddingBottom: rt.insets.bottom + theme.space.s12,
  },
}));

export default styles;
