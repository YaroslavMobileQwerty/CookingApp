import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  section: {
    gap: theme.space.s8,
  },
  title: {
    paddingHorizontal: theme.space.s20,
  },
  // Edge to edge: the 20 pt inset is inside the strip, so cards are not cut at the margin.
  strip: {
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s20,
  },
  card: {
    width: theme.metrics.homeCard,
    gap: theme.space.s6,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  photo: {
    height: theme.metrics.homeCardPhoto,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.fill.track,
  },
  remove: {
    position: 'absolute',
    top: theme.space.s4,
    right: theme.space.s4,
  },
}));

export default styles;
