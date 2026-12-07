import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useUnistyles } from 'react-native-unistyles';

import styles from './styles';
import type { RingProgressProps } from './types';

const clamp = (value: number) => Math.min(1, Math.max(0, value));

// The dish's ink fills the ring clockwise from the top over the `fill.track` groove.
export const RingProgress = ({
  progress,
  size,
  thickness,
  ink = 'first',
  children,
  testID,
}: RingProgressProps) => {
  const { theme } = useUnistyles();
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const centre = size / 2;

  return (
    <View style={styles.ring(size)} testID={testID}>
      <Svg width={size} height={size} style={styles.svg}>
        <Circle
          cx={centre}
          cy={centre}
          r={radius}
          stroke={theme.colors.fill.track}
          strokeWidth={thickness}
          fill={theme.colors.surface.card}
        />
        <Circle
          cx={centre}
          cy={centre}
          r={radius}
          stroke={theme.colors.recipe[ink]}
          strokeWidth={thickness}
          strokeDasharray={[circumference, circumference]}
          strokeDashoffset={circumference * (1 - clamp(progress))}
          fill="none"
          transform={`rotate(-90 ${centre} ${centre})`}
          testID={testID && `${testID}-arc`}
        />
      </Svg>
      {children}
    </View>
  );
};
