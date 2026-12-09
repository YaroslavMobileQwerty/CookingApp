import { StyleSheet } from 'react-native-unistyles';

// The «+» glyph on the round button, as on the approved G1 board (variant Б).
export const PLUS_GLYPH = 26;

const styles = StyleSheet.create(theme => ({
  // Flat: no frame, no shadow, no motion of its own.
  button: {
    width: theme.metrics.buttonLg,
    height: theme.metrics.buttonLg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.fill.accent,
    variants: {
      isPressed: {
        true: { backgroundColor: theme.colors.fill.accentPressed },
        false: {},
      },
    },
  },
}));

export default styles;
