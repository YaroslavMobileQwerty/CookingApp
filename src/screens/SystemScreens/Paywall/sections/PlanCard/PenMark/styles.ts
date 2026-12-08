import { StyleSheet } from 'react-native-unistyles';

// The marks as drawn on the approved J1 board (variant «М · було і стало»).
const TICK_SIZE = 20;
const ARROW_WIDTH = 28;
const ARROW_HEIGHT = 16;

export const TICK = {
  width: TICK_SIZE,
  height: TICK_SIZE,
  viewBox: '0 0 24 24',
  path: 'M4 13c2 1.5 3.5 3.5 5 6C12 12 16 7 21 4',
  strokeWidth: 2.8,
} as const;

export const ARROW = {
  width: ARROW_WIDTH,
  height: ARROW_HEIGHT,
  viewBox: '0 0 28 16',
  path: 'M2 9C9 5 17 6 25 8M25 8l-6-5M25 8l-7 4',
  strokeWidth: 2.4,
} as const;

const styles = StyleSheet.create({
  mark: {
    flexShrink: 0,
  },
});

export default styles;
