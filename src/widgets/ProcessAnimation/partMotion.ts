import { PART_PERIOD_MS, type PartMotion } from './scenes';

export interface PartFrame {
  opacity: number;
  translateY: number;
  rotateDeg: number;
  scaleX: number;
  scaleY: number;
}

const STILL: PartFrame = { opacity: 1, translateY: 0, rotateDeg: 0, scaleX: 1, scaleY: 1 };

// The keyframes of the approved board (`HOME_CSS` of 08.12.2026), on the 56 grid.
const LID_STOPS = [0, 0.18, 0.36, 0.58, 0.78, 1];
const LID_LIFT = [0, -2.6, 0, -1.6, 0, 0];
const LID_TILT = [0, -4, 0, 3, 0, 0];

// Where a part is in its cycle, from 0 to 1, at `clockMs` of the scene loop.
const phaseOf = (motion: PartMotion, clockMs: number, offsetMs: number): number => {
  'worklet';
  const period = PART_PERIOD_MS[motion];
  return ((clockMs + offsetMs) % period) / period;
};

// Piecewise linear between stops, held at the ends.
const between = (phase: number, stops: readonly number[], values: readonly number[]): number => {
  'worklet';
  if (phase <= stops[0]!) return values[0]!;
  for (let index = 1; index < stops.length; index += 1) {
    const end = stops[index]!;
    if (phase <= end) {
      const start = stops[index - 1]!;
      const share = (phase - start) / (end - start);
      return values[index - 1]! + (values[index]! - values[index - 1]!) * share;
    }
  }
  return values[values.length - 1]!;
};

// Up and back down once per cycle, smoothly.
const wave = (phase: number): number => {
  'worklet';
  return (1 - Math.cos(phase * 2 * Math.PI)) / 2;
};

// The pose of one layer at a moment of the loop. `unit` is one step of the 56 grid in points.
export const partFrame = (
  motion: PartMotion,
  clockMs: number,
  offsetMs: number,
  unit: number,
): PartFrame => {
  'worklet';
  const phase = phaseOf(motion, clockMs, offsetMs);
  switch (motion) {
    case 'steam':
      return {
        ...STILL,
        opacity: between(phase, [0, 0.3, 1], [0, 1, 0]),
        translateY: between(phase, [0, 1], [3, -6]) * unit,
      };
    case 'lid':
      return {
        ...STILL,
        translateY: between(phase, LID_STOPS, LID_LIFT) * unit,
        rotateDeg: between(phase, LID_STOPS, LID_TILT),
      };
    case 'bubble': {
      const size = between(phase, [0, 1], [0.4, 1]);
      return {
        ...STILL,
        opacity: between(phase, [0, 0.25, 1], [0, 1, 0]),
        translateY: between(phase, [0, 1], [0, -13]) * unit,
        scaleX: size,
        scaleY: size,
      };
    }
    case 'flames': {
      const lift = wave(phase);
      return { ...STILL, scaleX: 0.9 + 0.1 * lift, scaleY: 0.6 + 0.6 * lift };
    }
    case 'rock':
      return { ...STILL, rotateDeg: -5 + 10 * wave(phase) };
    case 'sizzle':
      return {
        ...STILL,
        opacity: between(phase, [0, 0.3, 1], [0, 1, 0]),
        translateY: between(phase, [0, 1], [2, -8]) * unit,
      };
    case 'glow':
      return { ...STILL, opacity: 0.05 + 0.55 * wave(phase) };
    case 'rise':
      return { ...STILL, scaleY: 0.55 + 0.6 * wave(phase) };
    default:
      return STILL;
  }
};
