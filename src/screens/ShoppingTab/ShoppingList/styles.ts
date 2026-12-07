import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  header: {
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
    paddingBottom: theme.space.s12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: theme.metrics.touchMin,
  },
  title: {
    flex: 1,
    minWidth: 0,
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
  section: {
    paddingTop: theme.space.s8,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
    minHeight: theme.metrics.touchMin,
  },
  sectionTitle: {
    flex: 1,
    minWidth: 0,
  },
  boughtActions: {
    alignItems: 'flex-start',
  },
  empty: {
    paddingTop: theme.space.s32,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
