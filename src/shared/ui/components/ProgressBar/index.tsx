import { View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { timing } from '~/shared/ui/motion';

import styles from './styles';
import type { ProgressBarProps } from './types';

const PERCENT = 100;

const clampShare = (value: number) => Math.min(1, Math.max(0, value));

// One line that fills from left to right in the dish's ink. The fill eases to a new value;
// with Reduce Motion it jumps there.
export const ProgressBar = ({
  progress,
  ink = 'first',
  accessibilityLabel,
  testID,
}: ProgressBarProps) => {
  const share = clampShare(progress);
  const percent = Math.round(share * PERCENT);

  const fillStyle = useAnimatedStyle(() => ({
    width: withTiming(`${share * PERCENT}%`, timing.normal),
  }));

  return (
    <View
      style={styles.track}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: PERCENT, now: percent }}
      testID={testID}
    >
      <Animated.View style={[styles.fill(ink), fillStyle]} />
    </View>
  );
};
