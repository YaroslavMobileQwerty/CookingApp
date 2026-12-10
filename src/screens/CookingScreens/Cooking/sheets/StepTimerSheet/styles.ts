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
  name: {
    flex: 1,
  },
  actions: {
    paddingTop: theme.space.s8,
  },
}));

export default styles;
