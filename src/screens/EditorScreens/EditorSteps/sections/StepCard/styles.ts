import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  card: {
    gap: theme.space.s12,
    padding: theme.space.s14,
    marginBottom: theme.space.s12,
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  number: {
    flex: 1,
  },
  photo: {
    width: '100%',
    aspectRatio: theme.metrics.photoAspect,
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.track,
  },
  // The settings rows run to the card's edges, like a list.
  settings: {
    marginHorizontal: -theme.space.s14,
  },
  labelField: {
    paddingHorizontal: theme.space.s14,
    paddingVertical: theme.space.s8,
  },
}));

export default styles;
