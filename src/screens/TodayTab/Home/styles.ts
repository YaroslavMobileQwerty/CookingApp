import { StyleSheet } from 'react-native-unistyles';

import { tabBarInset } from '~/shared/ui/styles/tabBarInset';

const styles = StyleSheet.create((theme, rt) => ({
  scroll: {
    flex: 1,
  },
  // The tab bar and the mini panel float over the content, which scrolls under them.
  content: {
    gap: theme.space.s16,
    paddingTop: theme.space.s6,
    paddingBottom: tabBarInset(theme, rt.insets.bottom),
  },
  block: {
    paddingHorizontal: theme.space.s20,
  },
  dev: {
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
  },
}));

export default styles;
