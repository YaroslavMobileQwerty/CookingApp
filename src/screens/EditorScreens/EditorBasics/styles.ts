import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  form: {
    gap: theme.space.s20,
    paddingTop: theme.space.s8,
  },
  cover: {
    width: '100%',
    aspectRatio: theme.metrics.photoAspect,
    overflow: 'hidden',
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.fill.track,
  },
  servings: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s12,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s8,
  },
}));

export default styles;
