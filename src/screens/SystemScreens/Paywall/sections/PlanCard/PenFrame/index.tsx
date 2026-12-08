import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useUnistyles } from 'react-native-unistyles';

import styles, { CIRCLE, STRIKE } from './styles';
import type { PenFrameProps } from './types';

// J1 · text marked in red pen, as in a notebook: the new price circled, the old one struck out.
export const PenFrame = ({ mark, children, testID }: PenFrameProps) => {
  const { theme } = useUnistyles();
  const variantStyles = styles.useVariants({ mark });
  const stroke = mark === 'circle' ? CIRCLE : STRIKE;

  return (
    <View style={variantStyles.frame} testID={testID}>
      {children}
      <View
        pointerEvents="none"
        style={variantStyles.stroke}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={stroke.viewBox}
          preserveAspectRatio="none"
          fill="none"
        >
          <Path
            d={stroke.path}
            stroke={theme.colors.text.danger}
            strokeWidth={stroke.strokeWidth}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </Svg>
      </View>
    </View>
  );
};
