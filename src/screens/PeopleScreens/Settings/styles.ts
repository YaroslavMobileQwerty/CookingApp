import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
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
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s24,
  },
  toast: {
    position: 'absolute',
    left: theme.space.s20,
    right: theme.space.s20,
    bottom: theme.space.s24,
  },
}));

export default styles;
