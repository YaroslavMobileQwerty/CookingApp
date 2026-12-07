import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  lines: {
    flex: 1,
    minWidth: 0,
  },
  actions: {
    gap: theme.space.s8,
  },
}));

export default styles;
