import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    flex: 1,
    gap: theme.space.s12,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  scope: {
    flex: 1,
  },
  filterButton: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: theme.space.s2,
    right: theme.space.s2,
  },
  chips: {
    flexGrow: 0,
  },
  chipsContent: {
    gap: theme.space.s8,
    paddingBottom: theme.space.s4,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: theme.space.s32,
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
