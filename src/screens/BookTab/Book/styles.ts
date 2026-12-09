import { StyleSheet } from 'react-native-unistyles';

import { tabBarInset } from '~/shared/ui/styles/tabBarInset';

const styles = StyleSheet.create((theme, rt) => {
  // The top of the floating tab bar (its `bottom` is the same expression as the bar's).
  const barTop =
    Math.max(rt.insets.bottom - theme.space.s8, theme.space.s12) + theme.metrics.tabBar;
  const panel = theme.metrics.miniPanel + theme.space.s8;

  return {
    header: {
      gap: theme.space.s4,
      paddingHorizontal: theme.space.s20,
      paddingTop: theme.space.s12,
      paddingBottom: theme.space.s12,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space.s8,
    },
    title: {
      flex: 1,
      minWidth: 0,
    },
    scroll: {
      flex: 1,
    },
    // The tab bar, the mini panel and the «+» float over the list, which scrolls under them.
    content: {
      paddingHorizontal: theme.space.s20,
      paddingBottom: tabBarInset(theme, rt.insets.bottom) + theme.metrics.buttonLg,
    },
    loading: {
      gap: theme.space.s12,
      paddingHorizontal: theme.space.s20,
    },
    tools: {
      gap: theme.space.s16,
      paddingBottom: theme.space.s4,
    },
    empty: {
      paddingVertical: theme.space.s24,
    },
    // Where the «+» of G1 stands: over the bar, raised above the mini panel while cooking.
    add: {
      position: 'absolute',
      right: theme.space.s12,
      variants: {
        isRaised: {
          true: { bottom: barTop + panel + theme.space.s16 },
          false: { bottom: barTop + theme.space.s16 },
        },
      },
    },
  };
});

export default styles;
