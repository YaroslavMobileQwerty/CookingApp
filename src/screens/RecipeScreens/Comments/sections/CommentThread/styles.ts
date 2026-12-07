import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  thread: {
    paddingVertical: theme.space.s4,
    borderTopWidth: theme.borderWidth.hairline,
    borderTopColor: theme.colors.border.rule,
  },
  expand: {
    alignItems: 'flex-start',
    paddingLeft: theme.metrics.avatar + theme.space.s12,
  },
  loading: {
    paddingLeft: theme.metrics.avatar + theme.space.s12,
    paddingVertical: theme.space.s4,
  },
}));

export default styles;
