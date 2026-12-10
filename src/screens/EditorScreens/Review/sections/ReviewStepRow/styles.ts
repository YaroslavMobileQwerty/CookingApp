import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    paddingVertical: theme.space.s4,
    borderBottomWidth: theme.borderWidth.hairline,
    borderBottomColor: theme.colors.border.rule,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    minHeight: theme.metrics.touchMin,
  },
  text: {
    flex: 1,
  },
  unsure: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: theme.space.s8,
    paddingLeft: theme.space.s40,
  },
}));

export default styles;
