import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  block: {
    gap: theme.space.s12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s16,
  },
  avatar: {
    width: theme.metrics.avatarLg,
    height: theme.metrics.avatarLg,
  },
  // The pencil sits on the avatar's lower right edge, ringed in white so it reads on any photo.
  badge: {
    position: 'absolute',
    right: -theme.space.s2,
    bottom: -theme.space.s2,
    width: theme.metrics.iconButtonSm,
    height: theme.metrics.iconButtonSm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.surface.card,
    backgroundColor: theme.colors.fill.accent,
  },
  lines: {
    flex: 1,
    minWidth: 0,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
