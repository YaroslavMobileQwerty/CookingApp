import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s8,
  },
  controls: {
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s8,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s16,
  },
  footer: {
    gap: theme.space.s4,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
