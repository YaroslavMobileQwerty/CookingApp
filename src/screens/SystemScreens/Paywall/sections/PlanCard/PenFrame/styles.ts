import { StyleSheet } from 'react-native-unistyles';

// The strokes as drawn on the approved J1 board (variant «М · було і стало»). Both stretch with
// the text they mark; the line keeps its width however far it is stretched.
export const CIRCLE = {
  viewBox: '0 0 232 132',
  path: 'M30 60C14 26 74 6 134 8C196 10 232 36 222 70C212 104 140 126 76 120C24 115 0 88 16 54C28 30 78 14 128 13',
  strokeWidth: 3,
} as const;

// Drawn across the vertical middle of its box, so it crosses the text whatever its height.
export const STRIKE = {
  viewBox: '0 0 62 24',
  path: 'M2 14.5C16 8.5 30 16.5 60 9.5',
  strokeWidth: 2.4,
} as const;

const styles = StyleSheet.create(theme => ({
  frame: {
    flexShrink: 0,
    alignSelf: 'center',
    variants: {
      mark: {
        // Air between the digits and the circle on every side, most on the left where the
        // stroke starts, ends and curls inwards.
        circle: {
          paddingTop: theme.space.s16,
          paddingRight: theme.space.s20,
          paddingBottom: theme.space.s12,
          paddingLeft: theme.space.s32,
        },
        strike: {},
      },
    },
  },
  stroke: {
    position: 'absolute',
    overflow: 'visible',
    variants: {
      mark: {
        circle: {
          ...StyleSheet.absoluteFillObject,
        },
        // A little past the text on both sides.
        strike: {
          top: 0,
          bottom: 0,
          left: -theme.space.s4,
          right: -theme.space.s4,
        },
      },
    },
  },
}));

export default styles;
