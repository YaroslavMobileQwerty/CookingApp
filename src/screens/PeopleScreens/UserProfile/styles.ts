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
  state: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.space.s20,
  },
  content: {
    gap: theme.space.s16,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s32,
  },
  answer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.space.s8,
  },
}));

export default styles;
