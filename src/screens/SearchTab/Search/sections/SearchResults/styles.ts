import { StyleSheet } from 'react-native-unistyles';

import { tabBarInset } from '~/shared/ui/styles/tabBarInset';

const styles = StyleSheet.create((theme, rt) => ({
  root: {
    flex: 1,
    gap: theme.space.s12,
  },
  // Out to the screen edges past the screen's side padding, so chips scroll off it, not clipped.
  chips: {
    flexGrow: 0,
    marginHorizontal: -theme.space.s20,
  },
  chipsContent: {
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s4,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: tabBarInset(theme, rt.insets.bottom),
  },
  loading: {
    gap: theme.space.s12,
  },
  more: {
    paddingVertical: theme.space.s12,
  },
  state: {
    flex: 1,
    justifyContent: 'center',
  },
}));

export default styles;
