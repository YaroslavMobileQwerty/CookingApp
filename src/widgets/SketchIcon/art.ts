// Drawings copied verbatim from the design canvas (C3 · «один флоу», block F, 11.12.2026): the
// dish-type tiles of «Чого хочеться» and the path cards of the entry. Only the colours are
// replaced: `ink` is the line (`icon.stroke`), `fill` the dish ink or the accent blue, `paper`
// the white under a line (`icon.onFill`). Do not redraw or approximate.

type Paint = 'ink' | 'fill' | 'paper' | 'none';

interface Painted {
  // The colour inside the shape; none by default.
  fill?: Paint;
  // The colour of the line; `ink` by default.
  stroke?: Paint;
  strokeWidth?: number;
}

export type SketchElement =
  | ({ kind: 'path'; d: string } & Painted)
  | ({ kind: 'circle'; cx: number; cy: number; r: number } & Painted)
  | ({ kind: 'rect'; x: number; y: number; width: number; height: number; rx: number } & Painted);

export interface SketchArt {
  viewBox: string;
  strokeWidth: number;
  elements: readonly SketchElement[];
}

const tile = (elements: readonly SketchElement[]): SketchArt => ({
  viewBox: '0 0 56 56',
  strokeWidth: 2.6,
  elements,
});

const DOT = 3.4;

export const SKETCH_ART = {
  breakfast: tile([
    {
      kind: 'path',
      d: 'M12 30c-3-10 6-17 14-14 8-6 21 1 17 12 4 8-6 15-15 12-8 4-18-2-16-10z',
      fill: 'paper',
    },
    { kind: 'circle', cx: 29, cy: 28, r: 6.5, fill: 'fill' },
  ]),
  lunch: tile([
    { kind: 'circle', cx: 28, cy: 28, r: 9, fill: 'fill' },
    {
      kind: 'path',
      d: 'M28 8v5M28 43v5M8 28h5M43 28h5M14 14l3.5 3.5M38.5 38.5L42 42M14 42l3.5-3.5M38.5 17.5L42 14',
    },
  ]),
  dinner: tile([
    { kind: 'path', d: 'M33 10a18 18 0 1 0 13 28 14 14 0 0 1-13-28z', fill: 'fill' },
    { kind: 'path', d: 'M42 12h.01M46 20h.01', strokeWidth: DOT },
  ]),
  soup: tile([
    { kind: 'path', d: 'M11 24h34v15a7 7 0 0 1-7 7H18a7 7 0 0 1-7-7z', fill: 'fill' },
    { kind: 'path', d: 'M5 27h6M45 27h6M15 18h26' },
    { kind: 'path', d: 'M23 6c0 2 3 2 3 4M30 6c0 2 3 2 3 4', stroke: 'fill' },
  ]),
  main: tile([
    { kind: 'circle', cx: 28, cy: 30, r: 19 },
    { kind: 'circle', cx: 28, cy: 30, r: 12, fill: 'paper' },
    { kind: 'path', d: 'M21 32c2-6 12-7 14-1-1 5-12 6-14 1z', fill: 'fill' },
  ]),
  salad: tile([
    { kind: 'path', d: 'M7 28h42a21 18 0 0 1-42 0z', fill: 'fill' },
    { kind: 'path', d: 'M17 27c0-8 6-12 11-12M28 27c1-6 7-10 13-9M23 19c-2-4 0-8 5-9' },
  ]),
  side: tile([
    { kind: 'path', d: 'M8 30h40a20 16 0 0 1-40 0z', fill: 'fill' },
    { kind: 'path', d: 'M13 29c3-9 27-9 30 0' },
    { kind: 'path', d: 'M22 23h.01M28 21h.01M34 23h.01', strokeWidth: DOT },
  ]),
  snack: tile([
    { kind: 'path', d: 'M14 46V26a9 8 0 0 1 3-15h22a9 8 0 0 1 3 15v20z', fill: 'paper' },
    { kind: 'path', d: 'M19 30h18v11H19z', fill: 'fill' },
  ]),
  baking: tile([
    { kind: 'rect', x: 8, y: 8, width: 40, height: 40, rx: 4 },
    { kind: 'rect', x: 14, y: 22, width: 28, height: 20, rx: 2, fill: 'fill' },
    { kind: 'path', d: 'M15 15h4M23 15h4M37 15h4' },
  ]),
  dessert: tile([
    { kind: 'path', d: 'M15 30h26l-4 16H19z', fill: 'fill' },
    { kind: 'path', d: 'M13 30a15 11 0 0 1 30 0z', fill: 'paper' },
    { kind: 'circle', cx: 28, cy: 14, r: 3.5 },
  ]),
  bread: tile([
    { kind: 'path', d: 'M8 40c0-13 9-20 20-20s20 7 20 20v4H8z', fill: 'fill' },
    { kind: 'path', d: 'M20 28l-3 6M29 26l-3 7M38 28l-3 6', stroke: 'paper' },
  ]),
  sauce: tile([
    { kind: 'path', d: 'M18 20h20v24a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z', fill: 'fill' },
    { kind: 'rect', x: 16, y: 12, width: 24, height: 8, rx: 2 },
  ]),
  // Entry · «З того, що є вдома»: a bag of groceries.
  home: {
    viewBox: '0 0 118 118',
    strokeWidth: 2.6,
    elements: [
      { kind: 'path', d: 'M22 50h74l-8 58H30z', fill: 'paper' },
      { kind: 'path', d: 'M40 50c0-14 38-14 38 0' },
      { kind: 'path', d: 'M30 50V30l10-8', stroke: 'fill' },
      { kind: 'path', d: 'M84 50c0-16 10-26 22-28', stroke: 'fill' },
      { kind: 'circle', cx: 59, cy: 38, r: 12, fill: 'fill' },
      { kind: 'path', d: 'M44 72h30M44 86h22', stroke: 'fill' },
    ],
  },
  // Entry · «Сфотографувати продукти»: a camera in a viewfinder, with a spark.
  photo: {
    viewBox: '0 0 118 118',
    strokeWidth: 2.6,
    elements: [
      {
        kind: 'path',
        d: 'M10 32V14a4 4 0 0 1 4-4h18M86 10h18a4 4 0 0 1 4 4v18M108 86v18a4 4 0 0 1-4 4H86M32 108H14a4 4 0 0 1-4-4V86',
        stroke: 'fill',
        strokeWidth: 4,
      },
      { kind: 'path', d: 'M28 48h14l8-8h18l8 8h14v36H28z', fill: 'paper' },
      { kind: 'circle', cx: 59, cy: 65, r: 12, fill: 'fill' },
      {
        kind: 'path',
        d: 'M92 26l2.6 7 7 2.6-7 2.6-2.6 7-2.6-7-7-2.6 7-2.6z',
        fill: 'fill',
        stroke: 'fill',
        strokeWidth: 2,
      },
    ],
  },
} as const satisfies Record<string, SketchArt>;

export type SketchName = keyof typeof SKETCH_ART;
