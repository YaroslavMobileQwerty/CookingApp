import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  row: {
    minHeight: theme.metrics.photoThumbSm + theme.space.s16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s12,
    paddingVertical: theme.space.s8,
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
    flex: 1,
    minWidth: 0,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: theme.space.s8,
  },
  stars: {
    flexDirection: 'row',
    gap: theme.space.s2,
  },
  // The open entry: a card, as on the board.
  card: {
    gap: theme.space.s10,
    marginVertical: theme.space.s8,
    paddingHorizontal: theme.space.s12,
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s12,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  titleLink: {
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  fold: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  // The chevron points up while the entry is open.
  up: {
    transform: [{ rotate: '180deg' }],
  },
  photo: {
    height: theme.metrics.historyPhoto,
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.track,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s16,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s6,
  },
  pressed: {
    opacity: theme.opacity.pressed,
  },
}));

export default styles;
