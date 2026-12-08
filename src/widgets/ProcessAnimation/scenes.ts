import type { ProcessName } from '~/widgets/ProcessIcon/icons';

// What each process does while it runs (docs/04-design.md, «Каталог анімацій процесів»; the
// approved B1 board of 08.12.2026): the pot boils, the pan rocks and sizzles, the oven glows and
// the dish rises, the kettle steams. Flames flicker under whatever stands on the fire.
//
// A scene is the process icon split into layers on the same 56 grid: the drawing of
// `ProcessIcon/icons.ts` is kept, its parts move. Each layer moves as a whole, by `transform` and
// `opacity` only.

// line: the outline only; filled: outline over the icon's fill; detail: a stroke over the fill
// (bubbles, the rising dish); flame: a flame, filled, no outline; glow: a light, filled, no
// outline.
export type ShapeRole = 'line' | 'filled' | 'detail' | 'flame' | 'glow';

export type SceneShape =
  | { kind: 'path'; d: string; role: ShapeRole }
  | { kind: 'circle'; cx: number; cy: number; r: number; role: ShapeRole }
  | {
      kind: 'rect';
      x: number;
      y: number;
      width: number;
      height: number;
      rx: number;
      role: ShapeRole;
    };

export type PartMotion =
  'still' | 'steam' | 'lid' | 'bubble' | 'flames' | 'rock' | 'sizzle' | 'glow' | 'rise';

export interface ScenePart {
  motion: PartMotion;
  shapes: readonly SceneShape[];
  // Where in its cycle the part starts, so neighbours do not move in step (a negative CSS delay).
  offsetMs?: number;
  // The point a part turns or grows around, on the 56 grid. The centre when absent.
  origin?: readonly [number, number];
  strokeWidth?: number;
  // Parts that ride on this one (the sizzle over a rocking pan).
  parts?: readonly ScenePart[];
}

export type LiveProcess = Exclude<ProcessName, 'other'>;

// One loop of the scene clock. Every period below divides it, so the loop has no seam.
export const SCENE_LOOP_MS = 6600;

export const PART_PERIOD_MS: Record<PartMotion, number> = {
  still: SCENE_LOOP_MS,
  steam: 1650,
  lid: 1100,
  bubble: 1320,
  flames: 550,
  rock: 1100,
  sizzle: 825,
  glow: 2200,
  rise: 2200,
};

// The detail strokes are thinner than the 3.4 outline.
const BUBBLE_STROKE = 1.8;
const DISH_STROKE = 2.6;
// The bottom of the grid, where the flames stand.
const FIRE_Y = 56;
const PAN_FIRE_Y = 55;

const flame = (x: number, y: number): SceneShape => ({
  kind: 'path',
  d: `M${x} ${y}c-3.2-2-2.6-5.2 0-8.4 2.6 3.2 3.2 6.4 0 8.4z`,
  role: 'flame',
});

const flames = (xs: readonly number[], y: number): ScenePart => ({
  motion: 'flames',
  shapes: xs.map(x => flame(x, y)),
  origin: [28, y],
});

const steam = (d: string, offsetMs: number): ScenePart => ({
  motion: 'steam',
  shapes: [{ kind: 'path', d, role: 'line' }],
  offsetMs,
});

const bubble = (cx: number, offsetMs: number): ScenePart => ({
  motion: 'bubble',
  shapes: [{ kind: 'circle', cx, cy: 40, r: 2.2, role: 'detail' }],
  offsetMs,
  origin: [cx, 40],
  strokeWidth: BUBBLE_STROKE,
});

const sizzle = (x: number, y: number, offsetMs: number): ScenePart => ({
  motion: 'sizzle',
  shapes: [{ kind: 'path', d: `M${x} ${y}v-3.5`, role: 'line' }],
  offsetMs,
});

export const PROCESS_SCENES: Record<LiveProcess, readonly ScenePart[]> = {
  // Boils: bubbles rise in the pot, steam over it, the lid hops.
  pot: [
    {
      motion: 'still',
      shapes: [
        { kind: 'path', d: 'M11 22h34v17a7 7 0 0 1-7 7H18a7 7 0 0 1-7-7z', role: 'filled' },
        { kind: 'path', d: 'M5 25h6M45 25h6', role: 'line' },
      ],
    },
    bubble(19, 300),
    bubble(28, 900),
    bubble(37, 600),
    steam('M24 10c0 2 3 2 3 4', 500),
    steam('M31 10c0 2 3 2 3 4', 1200),
    { motion: 'lid', shapes: [{ kind: 'path', d: 'M15 16h26', role: 'line' }], origin: [28, 16] },
    flames([19, 28, 37], FIRE_Y),
  ],
  // Fries: the pan rocks and sizzles.
  pan: [
    {
      motion: 'rock',
      shapes: [
        { kind: 'path', d: 'M6 30h30v3a9 9 0 0 1-9 9H15a9 9 0 0 1-9-9z', role: 'filled' },
        { kind: 'path', d: 'M36 32l16-7', role: 'line' },
      ],
      origin: [21, 34],
      parts: [sizzle(13, 25, 200), sizzle(21, 23, 550), sizzle(29, 25, 380)],
    },
    flames([13, 21, 29], PAN_FIRE_Y),
  ],
  // Bakes: the window glows and the dish rises.
  oven: [
    {
      motion: 'still',
      shapes: [
        { kind: 'rect', x: 8, y: 8, width: 40, height: 40, rx: 4, role: 'line' },
        { kind: 'rect', x: 14, y: 22, width: 28, height: 20, rx: 2, role: 'filled' },
        { kind: 'path', d: 'M15 15h4M23 15h4M37 15h4', role: 'line' },
      ],
    },
    {
      motion: 'glow',
      shapes: [{ kind: 'rect', x: 14, y: 22, width: 28, height: 20, rx: 2, role: 'glow' }],
    },
    {
      motion: 'rise',
      shapes: [{ kind: 'path', d: 'M20 39a8 7 0 0 1 16 0z', role: 'detail' }],
      origin: [28, 39],
      strokeWidth: DISH_STROKE,
    },
  ],
  // Boils water: steam from the spout, the lid trembles.
  kettle: [
    {
      motion: 'still',
      shapes: [
        { kind: 'path', d: 'M15 22h24l-3 24H18z', role: 'filled' },
        { kind: 'path', d: 'M39 27l9-7', role: 'line' },
      ],
    },
    steam('M50 15c0-2 3-2 3-4', 400),
    steam('M45 12c0-2 3-2 3-4', 1100),
    {
      motion: 'lid',
      shapes: [{ kind: 'path', d: 'M21 22a6 6 0 0 1 12 0M27 13v3', role: 'line' }],
      origin: [27, 19],
    },
    flames([20, 27, 34], FIRE_Y),
  ],
};

export const isLiveProcess = (process: ProcessName): process is LiveProcess => process !== 'other';
