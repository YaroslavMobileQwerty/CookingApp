import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  body: {
    flex: 1,
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  input: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: theme.space.s32,
  },
}));

export default styles;
