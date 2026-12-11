import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useUnistyles } from 'react-native-unistyles';

import { resolveTextColor } from '~/shared/ui/styles/intent';

import { GLYPH_VIEWBOX, GLYPHS, type GlyphElement } from '~/shared/ui/icons/glyphs';
import { DEFAULT_ICON_SIZE, DEFAULT_STROKE_WIDTH } from './styles';
import type { IconProps } from './types';

export const Icon = ({
  name,
  size = DEFAULT_ICON_SIZE,
  strokeWidth = DEFAULT_STROKE_WIDTH,
  intent = 'primary',
  ink,
  accessibilityLabel,
  testID,
}: IconProps) => {
  const { theme } = useUnistyles();
  const color = resolveTextColor(theme, intent, ink);
  const elements: readonly GlyphElement[] = GLYPHS[name];

  return (
    <Svg
      width={size}
      height={size}
      viewBox={GLYPH_VIEWBOX}
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {/* Keys carry the glyph name: react-native-svg keeps a prop that a reused element drops, so a
          filled path reused as an outline (bookmarkFilled → bookmark) would stay filled. */}
      {elements.map((element, index) => {
        const key = `${name}-${index}`;
        switch (element.kind) {
          case 'path':
            return 'isFilled' in element && element.isFilled ? (
              <Path key={key} d={element.d} fill={color} stroke="none" />
            ) : (
              <Path key={key} d={element.d} fill="none" strokeWidth={element.strokeWidth} />
            );
          case 'circle':
            return <Circle key={key} cx={element.cx} cy={element.cy} r={element.r} />;
          case 'rect':
            return (
              <Rect
                key={key}
                x={element.x}
                y={element.y}
                width={element.width}
                height={element.height}
                rx={element.rx}
              />
            );
        }
      })}
    </Svg>
  );
};
