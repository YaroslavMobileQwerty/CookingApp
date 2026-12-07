import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  section: {
    gap: theme.space.s4,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  headTitle: {
    flexGrow: 1,
    flexShrink: 1,
  },
  row: {
    minHeight: theme.metrics.touchMin,
    justifyContent: 'center',
    gap: theme.space.s4,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  text: {
    paddingLeft: theme.metrics.control + theme.space.s10,
    paddingBottom: theme.space.s6,
  },
}));

export default styles;
