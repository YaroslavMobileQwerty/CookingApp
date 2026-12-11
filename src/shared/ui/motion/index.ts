import { Easing as NativeEasing } from 'react-native';
import {
  Easing,
  FadeIn,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  LinearTransition,
  ReduceMotion,
  useReducedMotion,
  type WithSpringConfig,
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

// Springs: the value runs past its target and settles on it. The duration is the perceptual one
// (Reanimated lets the oscillation fade for half as long again); a damping ratio under 1 is what
// makes it bounce, the lower the further.
const springPreset = (duration: number, dampingRatio: number) =>
  ({
    duration,
    dampingRatio,
    reduceMotion: ReduceMotion.System,
  }) satisfies WithSpringConfig;

// Both are longer than any timing preset: a spring covers most of the way in the first third of
// its duration and spends the rest settling, so a short one reads as a jump.
export const spring = {
  // Arrives first and bounces visibly.
  bouncy: springPreset(2 * durations.slow, 0.55),
  // Arrives later and settles softly.
  soft: springPreset(3 * durations.slow, 0.7),
} as const;

// One view on the screen gives way to another in place (F7 · the postcard and the note field):
// what stays moves to its new place, what leaves fades out, what comes fades in. Skipped by
// Reanimated when Reduce Motion is on.
export const layoutChange = LinearTransition.duration(durations.normal)
  .easing(Easing.bezier(...easing.standard))
  .reduceMotion(ReduceMotion.System);
export const fadeIn = FadeIn.duration(durations.normal).reduceMotion(ReduceMotion.System);
export const fadeOut = FadeOut.duration(durations.fast).reduceMotion(ReduceMotion.System);

// Tabs inside a screen (G2 «Моя книга / Нещодавні / Пошук»): the new tab's content slides in
// from the side of the tab that was pressed and fades in. With Reduce Motion it is there at once.
export const tabFromEnd = FadeInRight.duration(durations.normal)
  .easing(Easing.bezier(...easing.standard))
  .reduceMotion(ReduceMotion.System);
export const tabFromStart = FadeInLeft.duration(durations.normal)
  .easing(Easing.bezier(...easing.standard))
  .reduceMotion(ReduceMotion.System);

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

// A clock that runs at an even pace and starts over (the process scenes); skipped by Reanimated
// when Reduce Motion is on.
export const linearLoop = {
  easing: Easing.linear,
  reduceMotion: ReduceMotion.System,
} as const;
