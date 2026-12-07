import { View } from 'react-native';

import styles from './styles';
import type { DotState, ProgressDotsProps } from './types';

const stateOf = (index: number, current: number): DotState => {
  if (index < current) return 'done';
  return index === current ? 'active' : 'future';
};

// One dot per step: done ones filled, the active one stretched in the dish's ink.
export const ProgressDots = ({
  total,
  current,
  ink = 'first',
  accessibilityLabel,
  testID,
}: ProgressDotsProps) => (
  <View
    style={styles.row}
    accessible
    accessibilityRole="progressbar"
    accessibilityLabel={accessibilityLabel}
    accessibilityValue={{ min: 1, max: total, now: Math.min(current + 1, total) }}
    testID={testID}
  >
    {Array.from({ length: total }, (_, index) => (
      <View
        key={index}
        style={styles.dot(stateOf(index, current), ink)}
        testID={testID && `${testID}-${stateOf(index, current)}`}
      />
    ))}
  </View>
);
