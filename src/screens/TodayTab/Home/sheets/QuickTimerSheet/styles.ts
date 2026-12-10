import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s16,
    paddingBottom: theme.space.s16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  actions: {
    paddingTop: theme.space.s8,
  },
}));

export default styles;
