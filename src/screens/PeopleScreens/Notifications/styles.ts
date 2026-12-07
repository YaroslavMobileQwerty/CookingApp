import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s4,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s8,
  },
  title: {
    flex: 1,
    alignItems: 'center',
  },
  // Balances the back button, so the title sits in the middle of the screen.
  headerSpacer: {
    width: theme.metrics.buttonMd,
  },
  content: {
    flexGrow: 1,
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s24,
  },
  banner: {
    gap: theme.space.s8,
  },
  markAll: {
    alignItems: 'flex-end',
  },
  state: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: theme.space.s32,
  },
  loading: {
    gap: theme.space.s8,
  },
}));

export default styles;
