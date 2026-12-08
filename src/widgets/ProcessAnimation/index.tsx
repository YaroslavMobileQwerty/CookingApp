import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { PROCESS_SWAY_MS as SWAY_MS, RINGING_PULSE_MS } from '~/domain/cooking/constants';
import { linearLoop, loopEasing as LOOP, useReduceMotion } from '~/shared/ui/motion';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { processColors } from '~/widgets/ProcessIcon/colors';

import { isLiveProcess, PROCESS_SCENES, SCENE_LOOP_MS } from './scenes';
import { ScenePart } from './ScenePart';
import styles, { PULSE_SCALE, SWAY_DEG } from './styles';
import type { ProcessAnimationProps } from './types';

// The process icon, alive (plan 1.6, package 5.8 item 1). While the process runs it shows the
// process itself: the pot boils, the pan sizzles, the oven glows, the kettle steams; «інше» sways.
// It pulses when it needs the cook. With Reduce Motion on, it is the still icon in every state.
export const ProcessAnimation = ({
  process,
  state,
  size,
  ink,
  tone = 'default',
  testID,
}: ProcessAnimationProps) => {
  const { theme } = useUnistyles();
  const isReducedMotion = useReduceMotion();
  const isScene = state === 'running' && !isReducedMotion && isLiveProcess(process);
  const rotation = useSharedValue(0);
  const scale = useSharedValue(1);
  const clock = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(rotation);
    cancelAnimation(scale);
    cancelAnimation(clock);
    rotation.value = 0;
    scale.value = 1;
    clock.value = 0;
    if (isReducedMotion) return;
    if (state === 'running' && isLiveProcess(process)) {
      clock.value = withRepeat(
        withTiming(SCENE_LOOP_MS, { duration: SCENE_LOOP_MS, ...linearLoop }),
        -1,
      );
    } else if (state === 'running') {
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
  }, [process, state, isReducedMotion, rotation, scale, clock]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }, { scale: scale.value }],
  }));

  if (isScene) {
    const colors = processColors(theme, tone, ink);
    return (
      <View style={styles.scene(size)} testID={testID}>
        {PROCESS_SCENES[process].map((part, index) => (
          <ScenePart key={index} part={part} clock={clock} size={size} colors={colors} />
        ))}
      </View>
    );
  }

  return (
    <Animated.View style={[styles.box, animatedStyle]} testID={testID}>
      <ProcessIcon
        process={process}
        size={size}
        ink={ink}
        tone={tone}
        testID={testID && `${testID}-still`}
      />
    </Animated.View>
  );
};
