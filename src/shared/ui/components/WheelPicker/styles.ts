import { StyleSheet } from 'react-native-unistyles';

import { MAX_FONT_SIZE_MULTIPLIER } from '~/shared/ui/components/StyledText/styles';

// A row grows with the system text size, up to the app's 130 % cap, and never below its height at
// 100 % (a touch target). The component reads the same height to place and snap the rows.
export const wheelRowHeight = (row: number, fontScale: number): number =>
  Math.round(row * Math.min(MAX_FONT_SIZE_MULTIPLIER, Math.max(1, fontScale)));

// Rows above and below the selected one.
export const sideRows = (rows: number): number => Math.floor(rows / 2);

const styles = StyleSheet.create((theme, rt) => ({
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.s8,
  },
  frame: {
    height: wheelRowHeight(theme.metrics.wheelRow, rt.fontScale) * theme.metrics.wheelRows,
    minWidth: theme.metrics.wheelWidth,
    overflow: 'hidden',
    borderWidth: theme.borderWidth.regular,
    borderRadius: theme.radius.sm,
    borderColor: theme.colors.border.strong,
    backgroundColor: theme.colors.surface.card,
    boxShadow: theme.shadows.paperSm,
  },
  // The selected row's band, behind the numbers: the blue tint of a chosen row (as E8's).
  band: {
    position: 'absolute',
    top: wheelRowHeight(theme.metrics.wheelRow, rt.fontScale) * sideRows(theme.metrics.wheelRows),
    left: 0,
    right: 0,
    height: wheelRowHeight(theme.metrics.wheelRow, rt.fontScale),
    backgroundColor: theme.colors.fill.selected,
  },
  column: {
    paddingTop:
      wheelRowHeight(theme.metrics.wheelRow, rt.fontScale) * sideRows(theme.metrics.wheelRows),
  },
  item: {
    height: wheelRowHeight(theme.metrics.wheelRow, rt.fontScale),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.space.s14,
  },
  // The rows next to the selected one read as muted under a half-opaque sheet of paper.
  veilTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height:
      wheelRowHeight(theme.metrics.wheelRow, rt.fontScale) * sideRows(theme.metrics.wheelRows),
    backgroundColor: theme.colors.surface.card,
    opacity: theme.opacity.disabled,
  },
  veilBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height:
      wheelRowHeight(theme.metrics.wheelRow, rt.fontScale) * sideRows(theme.metrics.wheelRows),
    backgroundColor: theme.colors.surface.card,
    opacity: theme.opacity.disabled,
  },
}));

export default styles;
