import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    paddingHorizontal: theme.space.s16,
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  headerTitle: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: theme.space.s20,
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s16,
  },
  summary: {
    gap: theme.space.s4,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s12,
  },
  section: {
    gap: theme.space.s12,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
  },
}));

export default styles;
