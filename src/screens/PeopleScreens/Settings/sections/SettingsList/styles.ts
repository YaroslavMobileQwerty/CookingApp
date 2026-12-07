import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // Sits between two list rows, so it draws the same rule above itself as they do.
  units: {
    gap: theme.space.s8,
    paddingVertical: theme.space.s12,
    borderTopWidth: theme.borderWidth.hairline,
    borderTopColor: theme.colors.border.rule,
  },
}));

export default styles;
