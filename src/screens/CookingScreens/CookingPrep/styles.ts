import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create(theme => ({
  header: {
    paddingHorizontal: theme.space.s20,
    minHeight: theme.metrics.touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  headerTitle: {
    flex: 1,
    alignItems: 'center',
  },
  // Balances «×», so the title sits in the middle of the screen.
  headerSpacer: {
    width: theme.metrics.buttonMd,
  },
  body: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  // The last rows scroll clear of the «+».
  content: {
    gap: theme.space.s16,
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s16,
    paddingBottom: theme.metrics.buttonLg + theme.space.s32,
  },
  // «≈ 50 хв» in a card, as on the approved F1 board.
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s14,
    padding: theme.space.s14,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paper,
  },
  summaryIcon: {
    width: theme.metrics.touchMin,
    height: theme.metrics.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.accent,
  },
  summaryText: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.s2,
  },
  shared: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space.s10,
    padding: theme.space.s12,
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.regular,
    borderStyle: 'dashed',
    borderColor: theme.colors.border.muted,
    backgroundColor: theme.colors.surface.card,
  },
  sharedText: {
    flex: 1,
    minWidth: 0,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.s12,
  },
  section: {
    gap: theme.space.s8,
  },
  // Past the right edge of the cards, like the «+» of G1.
  add: {
    position: 'absolute',
    right: theme.space.s12,
    bottom: theme.space.s16,
  },
  footer: {
    paddingHorizontal: theme.space.s20,
    paddingTop: theme.space.s12,
    borderTopWidth: theme.borderWidth.regular,
    borderTopColor: theme.colors.border.strong,
    backgroundColor: theme.colors.background.paper,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
  },
}));

export default styles;
