import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  input: {
    paddingVertical: theme.space.s6,
    paddingHorizontal: 0,
    borderBottomWidth: theme.borderWidth.regular,
    borderBottomColor: theme.colors.border.accent,
    ...theme.typography.noteLg,
    color: theme.colors.text.accent,
  },
}));

export default styles;
