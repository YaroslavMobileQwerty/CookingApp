import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s16,
    paddingHorizontal: theme.space.s20,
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
  // The minutes and seconds wheels, side by side in the middle of the sheet.
  time: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.space.s24,
  },
  actions: {
    paddingTop: theme.space.s8,
  },
}));

export default styles;
