import { StyleSheet } from 'react-native-unistyles';

import { tabBarInset } from '~/shared/ui/styles/tabBarInset';

const styles = StyleSheet.create((theme, rt) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s4,
    minHeight: theme.metrics.touchMin,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s8,
  },
  title: {
    flex: 1,
  },
  // The tab bar and the mini panel float over the list, which scrolls under them.
  content: {
    gap: theme.space.s16,
    paddingHorizontal: theme.space.s20,
    paddingBottom: tabBarInset(theme, rt.insets.bottom),
  },
  settings: {
    gap: theme.space.s8,
  },
}));

export default styles;
