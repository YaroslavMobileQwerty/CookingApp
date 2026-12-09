import { StyleSheet } from 'react-native-unistyles';

// Results scroll inside the dock past about five rows.
const RESULTS_MAX_HEIGHT = 236;
const DOCK_FROM_SCALE = 0.9;
export const DOCK_FROM = { scale: DOCK_FROM_SCALE } as const;

const styles = StyleSheet.create((theme, rt) => {
  // The top of the floating tab bar (its `bottom` is the same expression as the bar's).
  const barTop =
    Math.max(rt.insets.bottom - theme.space.s8, theme.space.s12) + theme.metrics.tabBar;
  const panel = theme.metrics.miniPanel + theme.space.s8;
  const aboveKeyboard = rt.insets.ime + theme.space.s8;

  return {
    // The «+» stands a little past the cards' right edge, so its circle does not run into their
    // border (08.12.2026).
    button: {
      position: 'absolute',
      right: theme.space.s12,
      variants: {
        isRaised: {
          true: { bottom: barTop + panel + theme.space.s16 },
          false: { bottom: barTop + theme.space.s16 },
        },
      },
    },
    backdrop: {
      ...StyleSheet.absoluteFillObject,
    },
    // Over the tab bar; while typing, over the keyboard.
    dock: {
      position: 'absolute',
      left: theme.space.s8,
      right: theme.space.s8,
      gap: theme.space.s10,
      padding: theme.space.s12,
      borderRadius: theme.radius.lg,
      borderWidth: theme.borderWidth.regular,
      borderColor: theme.colors.border.strong,
      backgroundColor: theme.colors.surface.card,
      boxShadow: theme.shadows.paper,
      transformOrigin: 'bottom right',
      variants: {
        isRaised: {
          true: { bottom: Math.max(barTop + panel + theme.space.s8, aboveKeyboard) },
          false: { bottom: Math.max(barTop + theme.space.s8, aboveKeyboard) },
        },
      },
    },
    top: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space.s8,
    },
    modes: {
      flex: 1,
    },
    results: {
      maxHeight: RESULTS_MAX_HEIGHT,
    },
    fieldRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space.s10,
    },
    field: {
      flex: 1,
    },
    submit: {
      width: theme.metrics.buttonLg,
      height: theme.metrics.buttonLg,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.full,
      backgroundColor: theme.colors.fill.accent,
      variants: {
        isDisabled: {
          true: { backgroundColor: theme.colors.fill.disabled },
          false: {},
        },
        isPressed: {
          true: { backgroundColor: theme.colors.fill.accentPressed },
          false: {},
        },
      },
    },
  };
});

export default styles;
