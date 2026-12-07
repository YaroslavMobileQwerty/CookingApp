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
  body: {
    flex: 1,
  },
  content: {
    gap: theme.space.s4,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s16,
  },
  row: {
    gap: theme.space.s4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s4,
    paddingHorizontal: theme.space.s20,
  },
  state: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s32,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
