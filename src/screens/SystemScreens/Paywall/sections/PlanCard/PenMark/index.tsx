import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useUnistyles } from 'react-native-unistyles';

import styles, { ARROW, TICK } from './styles';
import type { PenMarkProps } from './types';

// J1 · a pen mark: a blue tick before a benefit, a red arrow from the struck price to the new one.
// Decorative: the text next to it says the same.
export const PenMark = ({ kind, testID }: PenMarkProps) => {
  const { theme } = useUnistyles();
  const mark = kind === 'tick' ? TICK : ARROW;
  const color = kind === 'tick' ? theme.colors.icon.fill : theme.colors.text.danger;

  return (
    <View
      style={styles.mark}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={testID}
    >
      <Svg width={mark.width} height={mark.height} viewBox={mark.viewBox} fill="none">
        <Path
          d={mark.path}
          stroke={color}
          strokeWidth={mark.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
};
