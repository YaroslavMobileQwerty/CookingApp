import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  content: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s16,
  },
  hero: {
    alignItems: 'center',
    gap: theme.space.s4,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s6,
  },
  adjust: {
    flexDirection: 'row',
    gap: theme.space.s8,
  },
  adjustButton: {
    flex: 1,
  },
  actions: {
    gap: theme.space.s8,
  },
}));

export default styles;
