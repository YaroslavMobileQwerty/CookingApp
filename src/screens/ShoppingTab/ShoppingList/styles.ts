import { StyleSheet } from 'react-native-unistyles';

import { tabBarInset } from '~/shared/ui/styles/tabBarInset';

const styles = StyleSheet.create((theme, rt) => ({
  header: {
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
    paddingBottom: theme.space.s12,
  },
  // The header buttons keep a gap between them and from the title (07.12.2026 spacing rule).
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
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
    paddingBottom: tabBarInset(theme, rt.insets.bottom),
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
