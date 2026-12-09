import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  block: {
    gap: theme.space.s8,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s8,
  },
  link: {
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s2,
  },
  // Edge to edge, like the shelf.
  strip: {
    marginHorizontal: -theme.space.s20,
  },
  stripContent: {
    gap: theme.space.s16,
    paddingHorizontal: theme.space.s20,
  },
  dish: {
    maxWidth: theme.metrics.collectionCard + theme.metrics.photoThumbSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  thumb: {
    width: theme.metrics.photoThumbSm,
    height: theme.metrics.photoThumbSm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.track,
  },
  lines: {
    flexShrink: 1,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
