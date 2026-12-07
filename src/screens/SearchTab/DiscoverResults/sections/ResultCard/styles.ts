import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  root: {
    paddingBottom: theme.space.s12,
    borderBottomWidth: theme.borderWidth.hairline,
    borderBottomColor: theme.colors.border.rule,
  },
  footer: {
    gap: theme.space.s8,
    alignItems: 'flex-start',
  },
  status: {
    alignSelf: 'stretch',
  },
}));

export default styles;
