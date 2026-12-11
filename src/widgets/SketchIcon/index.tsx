import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useUnistyles } from 'react-native-unistyles';

import { SKETCH_ART, type SketchArt, type SketchElement } from './art';
import type { SketchIconProps } from './types';

// A drawing from the canvas: the dish-type tiles and the path cards of C3 · «Не знаю, що хочу».
// Decorative: the label next to it names what it shows.
export const SketchIcon = ({ art, size, ink, testID }: SketchIconProps) => {
  const { theme } = useUnistyles();
  const drawing: SketchArt = SKETCH_ART[art];
  const paints = {
    ink: theme.colors.icon.stroke,
    fill: ink ? theme.colors.recipe[ink] : theme.colors.icon.fill,
    paper: theme.colors.icon.onFill,
    none: 'none',
  };

  const paint = (element: SketchElement) => ({
    fill: paints[element.fill ?? 'none'],
    stroke: paints[element.stroke ?? 'ink'],
    strokeWidth: element.strokeWidth ?? drawing.strokeWidth,
  });

  return (
    <Svg
      width={size}
      height={size}
      viewBox={drawing.viewBox}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}
      testID={testID}
    >
      {drawing.elements.map((element, index) => {
        const key = `${art}-${index}`;
        switch (element.kind) {
          case 'path':
            return <Path key={key} d={element.d} {...paint(element)} />;
          case 'circle':
            return (
              <Circle key={key} cx={element.cx} cy={element.cy} r={element.r} {...paint(element)} />
            );
          case 'rect':
            return (
              <Rect
                key={key}
                x={element.x}
                y={element.y}
                width={element.width}
                height={element.height}
                rx={element.rx}
                {...paint(element)}
              />
            );
        }
      })}
    </Svg>
  );
};
