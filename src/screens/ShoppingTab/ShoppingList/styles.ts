import { StyleSheet } from 'react-native-unistyles';

import { tabBarInset } from '~/shared/ui/styles/tabBarInset';

const styles = StyleSheet.create((theme, rt) => ({
  header: {
    gap: theme.space.s14,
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
    gap: theme.space.s14,
    paddingTop: theme.space.s2,
    paddingHorizontal: theme.space.s20,
    paddingBottom: tabBarInset(theme, rt.insets.bottom),
  },
  // Variant Б (the board of 08.12.2026): each department is a white card on the ruled page.
  section: {
    paddingTop: theme.space.s4,
    paddingBottom: theme.space.s6,
    paddingHorizontal: theme.space.s14,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s6,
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
