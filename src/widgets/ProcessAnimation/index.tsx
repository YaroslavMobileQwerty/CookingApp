import { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { PROCESS_SWAY_MS as SWAY_MS, RINGING_PULSE_MS } from '~/domain/cooking/constants';
import { loopEasing as LOOP, useReduceMotion } from '~/shared/ui/motion';
import { ProcessIcon } from '~/widgets/ProcessIcon';

import styles, { PULSE_SCALE, SWAY_DEG } from './styles';
import type { ProcessAnimationProps } from './types';

// The process icon, alive (plan 1.6): it sways while the process runs and pulses when it needs
// the cook. With Reduce Motion on, it stays still in every state.
export const ProcessAnimation = ({ process, state, size, ink, testID }: ProcessAnimationProps) => {
  const isReducedMotion = useReduceMotion();
  const rotation = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(rotation);
    cancelAnimation(scale);
    rotation.value = 0;
    scale.value = 1;
    if (isReducedMotion) return;
    if (state === 'running') {
      rotation.value = withRepeat(
        withSequence(
          withTiming(SWAY_DEG, { duration: SWAY_MS / 4, ...LOOP }),
          withTiming(-SWAY_DEG, { duration: SWAY_MS / 2, ...LOOP }),
          withTiming(0, { duration: SWAY_MS / 4, ...LOOP }),
        ),
        -1,
      );
    } else if (state === 'attention') {
      scale.value = withRepeat(
        withSequence(
          withTiming(PULSE_SCALE, { duration: RINGING_PULSE_MS / 2, ...LOOP }),
          withTiming(1, { duration: RINGING_PULSE_MS / 2, ...LOOP }),
        ),
        -1,
      );
    }
  }, [state, isReducedMotion, rotation, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }, { scale: scale.value }],
  }));

  return (
    <Animated.View style={[styles.box, animatedStyle]} testID={testID}>
      <ProcessIcon process={process} size={size} ink={ink} />
    </Animated.View>
  );
};
