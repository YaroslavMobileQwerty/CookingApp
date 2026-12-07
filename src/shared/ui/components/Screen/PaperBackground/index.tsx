import { View } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';
import { useUnistyles } from 'react-native-unistyles';

import styles, { PATTERN_ID } from './styles';

// Ruled paper: a 1 pt line at the bottom of every 32 pt band. Placed inside scrolling content,
// the lines move with it.
export const PaperBackground = () => {
  const { theme } = useUnistyles();
  const { ruleStep } = theme.metrics;
  const line = theme.borderWidth.hairline;

  return (
    <View pointerEvents="none" style={styles.fill} testID="paper-background">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={PATTERN_ID} width={ruleStep} height={ruleStep} patternUnits="userSpaceOnUse">
            <Rect
              x={0}
              y={ruleStep - line}
              width={ruleStep}
              height={line}
              fill={theme.colors.background.rule}
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${PATTERN_ID})`} />
      </Svg>
    </View>
  );
};
