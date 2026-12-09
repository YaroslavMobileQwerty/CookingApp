import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // Edge to edge: the cards scroll out under the screen's side margins.
  shelf: {
    marginHorizontal: -theme.space.s20,
  },
  content: {
    gap: theme.space.s10,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s4,
  },
  card: {
    width: theme.metrics.collectionCard,
    overflow: 'hidden',
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
  },
  cover: {
    height: theme.metrics.collectionCardCover,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderBottomWidth: theme.borderWidth.regular,
    borderBottomColor: theme.colors.border.strong,
    backgroundColor: theme.colors.fill.track,
  },
  lines: {
    paddingHorizontal: theme.space.s8,
    paddingVertical: theme.space.s4,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
