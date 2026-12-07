import { Easing as NativeEasing } from 'react-native';
import {
  Easing,
  ReduceMotion,
  useReducedMotion,
  type WithTimingConfig,
} from 'react-native-reanimated';

import { paperTheme } from '~/shared/ui/styles/theme';

const { durations, easing } = paperTheme;

// Every preset follows the system «Reduce Motion» setting: Reanimated then jumps to the end
// value instead of animating.
const preset = (duration: number, curve: readonly [number, number, number, number]) =>
  ({
    duration,
    easing: Easing.bezier(...curve),
    reduceMotion: ReduceMotion.System,
  }) satisfies WithTimingConfig;

export const timing = {
  fast: preset(durations.fast, easing.standard),
  normal: preset(durations.normal, easing.standard),
  slow: preset(durations.slow, easing.standard),
  overshoot: preset(durations.normal, easing.overshoot),
} as const;

// Scene transitions of a navigator, which runs them on its own native driver. A fade only, so it
// needs no Reduce Motion variant: page changes keep a short fade there too.
export const navigatorFade = {
  animation: 'timing',
  config: { duration: durations.normal, easing: NativeEasing.bezier(...easing.standard) },
} as const;

// The system «Reduce Motion» setting (motion-haptics-sound.mdc): loops become still states, the
// icon flight becomes a short fade.
export const useReduceMotion = (): boolean => useReducedMotion();

// A loop that eases in and out; skipped by Reanimated when Reduce Motion is on.
export const loopEasing = {
  easing: Easing.inOut(Easing.sin),
  reduceMotion: ReduceMotion.System,
} as const;
