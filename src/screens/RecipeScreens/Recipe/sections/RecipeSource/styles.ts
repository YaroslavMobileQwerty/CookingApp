import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  section: {
    gap: theme.space.s2,
    paddingTop: theme.space.s8,
    borderTopWidth: theme.borderWidth.hairline,
    borderTopColor: theme.colors.border.rule,
  },
}));

export default styles;
