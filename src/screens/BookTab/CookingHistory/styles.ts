import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    paddingHorizontal: theme.space.s20,
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
  },
  group: {
    gap: theme.space.s4,
    paddingBottom: theme.space.s12,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
  },
}));

export default styles;
