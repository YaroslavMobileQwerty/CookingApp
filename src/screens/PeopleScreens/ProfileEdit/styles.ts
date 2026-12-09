import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
    paddingHorizontal: theme.space.s20,
    paddingBottom: theme.space.s8,
  },
  title: {
    flex: 1,
    alignItems: 'center',
  },
  // Balances the back button, so the title sits in the middle of the screen.
  headerSpacer: {
    width: theme.metrics.buttonMd,
  },
  // `FormScroll` already keeps the side margins.
  content: {
    gap: theme.space.s16,
    paddingBottom: theme.space.s24,
  },
  avatar: {
    alignSelf: 'center',
    minWidth: theme.metrics.touchMin,
    minHeight: theme.metrics.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.space.s8,
    variants: {
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
    },
  },
  // The «+» on the avatar's lower right edge, ringed in white so it reads on any photo.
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
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s8,
  },
}));

export default styles;
