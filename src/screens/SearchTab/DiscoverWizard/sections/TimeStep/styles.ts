import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  scroll: {
    flex: 1,
  },
  content: {
    gap: theme.space.s24,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s24,
  },
  group: {
    gap: theme.space.s8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  servings: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s12,
  },
}));

export default styles;
