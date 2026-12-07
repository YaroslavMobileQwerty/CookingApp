import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    gap: theme.space.s4,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  line: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  printed: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.space.s10,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  note: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    paddingLeft: theme.space.s20,
  },
}));

export default styles;
