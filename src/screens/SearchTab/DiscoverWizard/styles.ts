import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  body: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
