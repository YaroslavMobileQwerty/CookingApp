import { StyleSheet } from 'react-native-unistyles';

// The arrow after «Що написати, коли готово» (board E4 · А).
export const TIMER_CHEVRON_SIZE = 16;

const styles = StyleSheet.create(theme => ({
  // A folded step: number, title, «where · how long», and an arrow to open it.
  folded: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    minHeight: theme.metrics.listItem,
    paddingVertical: theme.space.s6,
    borderBottomWidth: theme.borderWidth.hairline,
    borderBottomColor: theme.colors.border.rule,
  },
  foldedButton: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    minHeight: theme.metrics.touchMin,
  },
  foldedText: {
    flex: 1,
    minWidth: 0,
  },
  card: {
    gap: theme.space.s8,
    padding: theme.space.s12,
    marginVertical: theme.space.s8,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.accent,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  photo: {
    width: theme.metrics.photoThumb,
    height: theme.metrics.photoThumb,
    overflow: 'hidden',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.track,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.space.s8,
  },
  // What the timer says and whether the next step waits: label — value rows on light blue.
  timer: {
    paddingHorizontal: theme.space.s12,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.fill.accentSoft,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s10,
    minHeight: theme.metrics.touchMin,
    paddingVertical: theme.space.s4,
  },
  timerRowRuled: {
    borderTopWidth: theme.borderWidth.hairline,
    borderTopColor: theme.colors.border.accentRule,
  },
  timerKey: {
    flex: 1,
    minWidth: 0,
  },
  // The value gives way to the label first, so a long reply ends in «…».
  timerValue: {
    flexShrink: 1,
    maxWidth: '50%',
  },
}));

export default styles;
