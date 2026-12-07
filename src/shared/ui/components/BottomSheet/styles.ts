import { StyleSheet } from 'react-native-unistyles';

const styles = StyleSheet.create((theme, rt) => ({
  // Passed to @gorhom/bottom-sheet as props.
  background: {
    backgroundColor: theme.colors.surface.card,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    borderTopWidth: theme.borderWidth.regular,
    borderColor: theme.colors.border.strong,
  },
  handle: {
    paddingTop: theme.space.s8,
    paddingBottom: theme.space.s12,
  },
  handleIndicator: {
    width: theme.metrics.sheetHandleWidth,
    height: theme.metrics.sheetHandleHeight,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.handle,
  },
  backdrop: {
    backgroundColor: theme.colors.overlay.scrim,
  },
  content: {
    gap: theme.space.s12,
    paddingTop: theme.space.s8,
    paddingHorizontal: theme.space.s20,
    // The home indicator's inset, or the mock-up's bottom padding where there is none.
    paddingBottom: Math.max(theme.space.s24, rt.insets.bottom),
  },
  close: {
    position: 'absolute',
    top: 0,
    right: theme.space.s16,
    zIndex: 1,
  },
}));

export default styles;
