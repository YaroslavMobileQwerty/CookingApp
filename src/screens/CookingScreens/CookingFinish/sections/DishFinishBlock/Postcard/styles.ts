import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  tilt: {
    transform: [{ rotate: `${theme.metrics.postcardTilt}deg` }],
  },
  card: {
    gap: theme.space.s8,
    padding: theme.space.s12,
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
  },
  frame: {
    width: '100%',
    aspectRatio: theme.metrics.photoAspect,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
  },
  slot: {
    width: '100%',
    aspectRatio: theme.metrics.photoAspect,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.s8,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderStyle: 'dashed',
    borderColor: theme.colors.border.muted,
    backgroundColor: theme.colors.background.paper,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  stars: {
    flexDirection: 'row',
  },
  star: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // «приготовано з CookMore» keeps to the right edge; on a narrow card it takes two lines.
  madeWith: {
    flex: 1,
    alignItems: 'flex-end',
  },
}));

export default styles;
