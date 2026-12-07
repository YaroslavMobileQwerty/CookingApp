// Process icons copied verbatim from the design canvas (I5 · «Звуки за процесами», A5 · the
// sample notification): viewBox 0 0 56 56. Only the colours are replaced, with the theme's
// `icon.*` values. Do not redraw or approximate.

export type ProcessIconElement =
  // `hasFill`: the shape is filled with the icon's fill colour under its outline.
  // `isOnFill`: a detail drawn over the fill, stroked in `icon.onFill` (docs/09, «Іконки процесів»).
  | { kind: 'path'; d: string; hasFill?: boolean; isOnFill?: boolean }
  | { kind: 'circle'; cx: number; cy: number; r: number; hasFill?: boolean }
  | {
      kind: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      rx: number;
      hasFill?: boolean;
    };

export const PROCESS_ICON_VIEWBOX = '0 0 56 56';

export const PROCESS_ICONS = {
  pot: [
    { kind: 'path', d: 'M11 22h34v17a7 7 0 0 1-7 7H18a7 7 0 0 1-7-7z', hasFill: true },
    { kind: 'path', d: 'M5 25h6M45 25h6M15 16h26M24 10c0 2 3 2 3 4M31 10c0 2 3 2 3 4' },
  ],
  pan: [
    { kind: 'path', d: 'M6 30h30v3a9 9 0 0 1-9 9H15a9 9 0 0 1-9-9z', hasFill: true },
    { kind: 'path', d: 'M36 32l16-7' },
  ],
  oven: [
    { kind: 'rect', x: 8, y: 8, width: 40, height: 40, rx: 4 },
    { kind: 'rect', x: 14, y: 22, width: 28, height: 20, rx: 2, hasFill: true },
    { kind: 'path', d: 'M15 15h4M23 15h4M37 15h4' },
  ],
  kettle: [
    { kind: 'path', d: 'M15 22h24l-3 24H18z', hasFill: true },
    { kind: 'path', d: 'M39 27l9-7M21 22a6 6 0 0 1 12 0M27 13v3' },
  ],
  other: [
    { kind: 'circle', cx: 28, cy: 30, r: 17, hasFill: true },
    { kind: 'path', d: 'M28 20v10l7 5', isOnFill: true },
  ],
} as const satisfies Record<string, readonly ProcessIconElement[]>;

export type ProcessName = keyof typeof PROCESS_ICONS;
