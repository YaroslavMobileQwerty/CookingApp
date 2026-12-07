import { View } from 'react-native';

import styles from './styles';
import type { QuestionProgressProps } from './types';

// «Смужка прогресу»: one segment per question, filled up to the current one. Not pressable.
export const QuestionProgress = ({ total, current, accessibilityLabel }: QuestionProgressProps) => (
  <View
    style={styles.row}
    accessible
    accessibilityRole="progressbar"
    accessibilityLabel={accessibilityLabel}
    accessibilityValue={{ min: 1, max: total, now: current + 1 }}
    testID="tastes-progress"
  >
    {Array.from({ length: total }, (_, index) => (
      <View key={index} style={styles.segment(index <= current)} />
    ))}
  </View>
);
