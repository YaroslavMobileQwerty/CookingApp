import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  // «Не знаю, що хочу»: a photo of a dish with the words over its shaded bottom. The card grows
  // with the text at large sizes.
  card: {
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface.inverse,
    boxShadow: theme.shadows.paper,
    variants: {
      isCompact: {
        true: { minHeight: theme.metrics.discoverCardCompact },
        false: { minHeight: theme.metrics.discoverCard },
      },
    },
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
  // A bundled image is drawn at its own size unless given one: the four edges alone are not enough.
  photo: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  shade: {
    ...StyleSheet.absoluteFillObject,
    backgroundImage: `linear-gradient(180deg, ${theme.colors.overlay.photoShadeTop} 28%, ${theme.colors.overlay.photoShadeBottom} 100%)`,
  },
  // Fills the card, so the arrow can sit in the middle of its whole height. The vertical padding
  // lives on the text, which stays on the shaded bottom.
  body: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.space.s12,
    paddingHorizontal: theme.space.s16,
  },
  text: {
    flex: 1,
    gap: theme.space.s4,
    paddingBottom: theme.space.s16,
    variants: {
      isCompact: {
        true: { paddingTop: theme.space.s24 },
        false: { paddingTop: theme.space.s48 },
      },
    },
  },
  go: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface.card,
    variants: {
      isCompact: {
        // B1: centred on the card's height. C1: beside the text, on the shaded bottom.
        true: { alignSelf: 'center' },
        false: { marginBottom: theme.space.s16 },
      },
    },
  },
}));

export default styles;
