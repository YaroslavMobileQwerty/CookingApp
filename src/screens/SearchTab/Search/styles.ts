import { StyleSheet } from 'react-native-unistyles';

import { tabBarInset } from '~/shared/ui/styles/tabBarInset';

const styles = StyleSheet.create((theme, rt) => ({
  body: {
    flex: 1,
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  input: {
    flex: 1,
  },
  badge: {
    position: 'absolute',
    top: theme.space.s2,
    right: theme.space.s2,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: tabBarInset(theme, rt.insets.bottom),
  },
}));

export default styles;
