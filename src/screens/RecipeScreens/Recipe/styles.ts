import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    paddingHorizontal: theme.space.s20,
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  spacer: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: theme.space.s20,
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
  },

  translate: {
    alignItems: 'flex-start',
  },
  loading: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
    paddingVertical: theme.space.s12,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
  },
}));

export default styles;
