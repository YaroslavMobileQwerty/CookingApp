import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { PROCESS_ICON_VIEWBOX } from '~/widgets/ProcessIcon/icons';
import { PROCESS_STROKE_WIDTH } from '~/widgets/ProcessIcon/styles';

import { partFrame } from '~/widgets/ProcessAnimation/partMotion';
import type { SceneShape, ShapeRole } from '~/widgets/ProcessAnimation/scenes';
import styles from './styles';
import type { ScenePartProps } from './types';

const GRID = 56;
const CENTRE = GRID / 2;

// One moving layer of a process scene, and the layers that ride on it.
export const ScenePart = ({ part, clock, size, colors }: ScenePartProps) => {
  const unit = size / GRID;
  const [originX, originY] = part.origin ?? [CENTRE, CENTRE];
  const offsetMs = part.offsetMs ?? 0;
  const { motion } = part;

  const animatedStyle = useAnimatedStyle(() => {
    const frame = partFrame(motion, clock.value, offsetMs, unit);
    return {
      opacity: frame.opacity,
      transform: [
        { translateY: frame.translateY },
        { rotate: `${frame.rotateDeg}deg` },
        { scaleX: frame.scaleX },
        { scaleY: frame.scaleY },
      ],
    };
  });

  const paint = (role: ShapeRole) => {
    switch (role) {
      case 'filled':
        return { fill: colors.fill, stroke: colors.line };
      case 'detail':
        return { fill: 'none', stroke: colors.detail };
      case 'flame':
        return { fill: colors.flame, stroke: 'none' };
      case 'glow':
        return { fill: colors.detail, stroke: 'none' };
      default:
        return { fill: 'none', stroke: colors.line };
    }
  };

  const draw = (shape: SceneShape, index: number) => {
    const { fill, stroke } = paint(shape.role);
    switch (shape.kind) {
      case 'path':
        return <Path key={index} d={shape.d} fill={fill} stroke={stroke} />;
      case 'circle':
        return (
          <Circle key={index} cx={shape.cx} cy={shape.cy} r={shape.r} fill={fill} stroke={stroke} />
        );
      case 'rect':
        return (
          <Rect
            key={index}
            x={shape.x}
            y={shape.y}
            width={shape.width}
            height={shape.height}
            rx={shape.rx}
            fill={fill}
            stroke={stroke}
          />
        );
    }
  };

  return (
    <Animated.View style={[styles.layer(originX * unit, originY * unit), animatedStyle]}>
      <Svg
        width={size}
        height={size}
        viewBox={PROCESS_ICON_VIEWBOX}
        strokeWidth={part.strokeWidth ?? PROCESS_STROKE_WIDTH}
        strokeLinecap="round"
        strokeLinejoin="round"
        accessible={false}
      >
        {part.shapes.map(draw)}
      </Svg>
      {part.parts?.map((rider, index) => (
        <ScenePart key={index} part={rider} clock={clock} size={size} colors={colors} />
      ))}
    </Animated.View>
  );
};
