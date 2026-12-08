import { StyleSheet } from 'react-native-unistyles';

// Room for «за перший» on one line; less than that and the note goes under the price.
const OFFER_NOTE_MIN_WIDTH = 72;

const styles = StyleSheet.create(theme => ({
  card: {
    minHeight: theme.metrics.listItem,
    paddingVertical: theme.space.s12,
    paddingHorizontal: theme.space.s14,
    borderRadius: theme.radius.md,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paperSm,
    variants: {
      isSelected: {
        true: { boxShadow: theme.shadows.ink },
        false: {},
      },
      isPressed: {
        true: { opacity: theme.opacity.pressed },
        false: {},
      },
      isOffer: {
        true: { gap: theme.space.s4 },
        false: { flexDirection: 'row', alignItems: 'center', gap: theme.space.s12 },
      },
    },
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
  },
  circle: {
    width: theme.metrics.control,
    height: theme.metrics.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
  },
  dot: {
    width: theme.metrics.controlDot,
    height: theme.metrics.controlDot,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.accent,
  },
  // The offer is one line; when a long price or a large text leaves the note no room, the note
  // moves under the price instead of breaking letter by letter.
  offer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: theme.space.s8,
  },
  offerNote: {
    flex: 1,
    minWidth: OFFER_NOTE_MIN_WIDTH,
  },
  badge: {
    flex: 1,
  },
  prices: {
    alignItems: 'flex-end',
    flexShrink: 0,
  },
}));

export default styles;
