import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useUnistyles } from 'react-native-unistyles';

import { processColors } from './colors';
import { PROCESS_ICON_VIEWBOX, PROCESS_ICONS, type ProcessIconElement } from './icons';
import { DEFAULT_PROCESS_ICON_SIZE, PROCESS_STROKE_WIDTH } from './styles';
import type { ProcessIconProps } from './types';

// A cookware or zone icon (docs/09-design-system.md, «Іконки процесів»). Decorative: the label
// next to it names the process.
export const ProcessIcon = ({
  process,
  size = DEFAULT_PROCESS_ICON_SIZE,
  tone = 'default',
  ink,
  testID,
}: ProcessIconProps) => {
  const { theme } = useUnistyles();
  const colors = processColors(theme, tone, ink);
  const elements: readonly ProcessIconElement[] = PROCESS_ICONS[process];

  return (
    <Svg
      width={size}
      height={size}
      viewBox={PROCESS_ICON_VIEWBOX}
      fill="none"
      stroke={colors.line}
      strokeWidth={PROCESS_STROKE_WIDTH}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}
      testID={testID}
    >
      {elements.map((element, index) => {
        const fill = element.hasFill ? colors.fill : 'none';
        switch (element.kind) {
          case 'path':
            return 'isOnFill' in element && element.isOnFill ? (
              <Path key={index} d={element.d} fill="none" stroke={colors.detail} />
            ) : (
              <Path key={index} d={element.d} fill={fill} />
            );
          case 'circle':
            return <Circle key={index} cx={element.cx} cy={element.cy} r={element.r} fill={fill} />;
          case 'rect':
            return (
              <Rect
                key={index}
                x={element.x}
                y={element.y}
                width={element.width}
                height={element.height}
                rx={element.rx}
                fill={fill}
              />
            );
        }
      })}
    </Svg>
  );
};
