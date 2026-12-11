// Interface icons copied verbatim from the design canvas (viewBox 0 0 18 18, stroke 2 by default).
// Generated from the canvas source; do not redraw or approximate. Colours come from the theme.

export type GlyphElement =
  // `isFilled`: a solid shape (a brand mark), drawn with the colour as fill and no stroke.
  | { kind: 'path'; d: string; strokeWidth?: number; isFilled?: boolean }
  | { kind: 'circle'; cx: number; cy: number; r: number }
  | { kind: 'rect'; x: number; y: number; width: number; height: number; rx: number };

export const GLYPH_VIEWBOX = '0 0 18 18';

export const GLYPHS = {
  close: [{ kind: 'path', d: 'M3 3l12 12M15 3L3 15' }],
  back: [{ kind: 'path', d: 'M11 3L5 9l6 6' }],
  list: [{ kind: 'path', d: 'M7 4h8M7 9h8M7 14h8M3 4h.01M3 9h.01M3 14h.01' }],
  more: [{ kind: 'path', d: 'M4 9h.01M9 9h.01M14 9h.01', strokeWidth: 3 }],
  bell: [
    { kind: 'path', d: 'M5 13V8a4 4 0 0 1 8 0v5l1.5 1.5h-11z' },
    { kind: 'path', d: 'M7.5 16h3' },
  ],
  search: [
    { kind: 'circle', cx: 8, cy: 8, r: 5 },
    { kind: 'path', d: 'M12 12l4 4' },
  ],
  plus: [{ kind: 'path', d: 'M9 3v12M3 9h12' }],
  minus: [{ kind: 'path', d: 'M3 9h12' }],
  check: [{ kind: 'path', d: 'M3 9.5l4 4L15 5' }],
  chev: [{ kind: 'path', d: 'M7 4l5 5-5 5' }],
  chevdown: [{ kind: 'path', d: 'M4 7l5 5 5-5' }],
  filter: [{ kind: 'path', d: 'M2 4h14M5 9h8M7.5 14h3' }],
  share: [
    { kind: 'path', d: 'M9 2v10M5 6l4-4 4 4' },
    { kind: 'path', d: 'M3 10v5h12v-5' },
  ],
  bookmark: [{ kind: 'path', d: 'M4 2h10v14l-5-4-5 4z' }],
  // D1 «Закладка» of a saved recipe: the same outline, filled.
  bookmarkFilled: [
    { kind: 'path', d: 'M4 2h10v14l-5-4-5 4z', isFilled: true },
    { kind: 'path', d: 'M4 2h10v14l-5-4-5 4z' },
  ],
  camera: [
    { kind: 'path', d: 'M2 6h3l2-2h4l2 2h3v9H2z' },
    { kind: 'circle', cx: 9, cy: 10, r: 3 },
  ],
  clock: [
    { kind: 'circle', cx: 9, cy: 9, r: 7 },
    { kind: 'path', d: 'M9 5v4l3 2' },
  ],
  people: [
    { kind: 'circle', cx: 6.5, cy: 6, r: 2.5 },
    { kind: 'path', d: 'M2 15a4.5 4.5 0 0 1 9 0' },
    { kind: 'circle', cx: 12.5, cy: 7, r: 2 },
    { kind: 'path', d: 'M12 11a4 4 0 0 1 4.5 4' },
  ],
  spark: [{ kind: 'path', d: 'M9 2l1.6 4.4L15 8l-4.4 1.6L9 14l-1.6-4.4L3 8l4.4-1.6z' }],
  link: [
    { kind: 'path', d: 'M7.5 10.5l3-3' },
    { kind: 'path', d: 'M6 8L4 10a3 3 0 0 0 4 4l2-2' },
    { kind: 'path', d: 'M12 10l2-2a3 3 0 0 0-4-4L8 6' },
  ],
  pen: [
    { kind: 'path', d: 'M3 15l1-4 8-8 3 3-8 8z' },
    { kind: 'path', d: 'M10 5l3 3' },
  ],
  trash: [{ kind: 'path', d: 'M3 5h12M7 5V3h4v2M5 5l1 10h6l1-10' }],
  flag: [{ kind: 'path', d: 'M4 16V2M4 3h9l-2 3.5L13 10H4' }],
  lock: [
    { kind: 'rect', x: 3.5, y: 8, width: 11, height: 8, rx: 1.5 },
    { kind: 'path', d: 'M6 8V5.5a3 3 0 0 1 6 0V8' },
  ],
  globe: [
    { kind: 'circle', cx: 9, cy: 9, r: 7 },
    { kind: 'path', d: 'M2 9h14M9 2c2.5 2.5 2.5 11.5 0 14M9 2c-2.5 2.5-2.5 11.5 0 14' },
  ],
  // I1 · «Налаштування»: a cog (owner's request, 07.12.2026: the rays read as a sun). Redrawn on
  // the 18 pt grid from the common 24 pt «settings» outline, with a thinner stroke for its teeth.
  gear: [
    { kind: 'path', strokeWidth: 1.6, d: 'M11.25 9a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 1 1 4.5 0z' },
    {
      kind: 'path',
      strokeWidth: 1.6,
      d: 'M14.5 11.2a1.24 1.24 0 0 0 0.247 1.36l0.045 0.045a1.5 1.5 0 0 1 0 2.12 1.5 1.5 0 0 1 -2.12 0l-0.045 -0.045a1.24 1.24 0 0 0 -1.36 -0.247 1.24 1.24 0 0 0 -0.75 1.13V15.8a1.5 1.5 0 0 1 -1.5 1.5 1.5 1.5 0 0 1 -1.5 -1.5v-0.0675A1.24 1.24 0 0 0 6.75 14.5a1.24 1.24 0 0 0 -1.36 0.247l-0.045 0.045a1.5 1.5 0 0 1 -2.12 0 1.5 1.5 0 0 1 0 -2.12l0.045 -0.045a1.24 1.24 0 0 0 0.247 -1.36 1.24 1.24 0 0 0 -1.13 -0.75H2.25a1.5 1.5 0 0 1 -1.5 -1.5 1.5 1.5 0 0 1 1.5 -1.5h0.0675A1.24 1.24 0 0 0 3.45 6.75a1.24 1.24 0 0 0 -0.247 -1.36l-0.045 -0.045a1.5 1.5 0 0 1 0 -2.12 1.5 1.5 0 0 1 2.12 0l0.045 0.045a1.24 1.24 0 0 0 1.36 0.247H6.75a1.24 1.24 0 0 0 0.75 -1.13V2.25a1.5 1.5 0 0 1 1.5 -1.5 1.5 1.5 0 0 1 1.5 1.5v0.0675a1.24 1.24 0 0 0 0.75 1.13 1.24 1.24 0 0 0 1.36 -0.247l0.045 -0.045a1.5 1.5 0 0 1 2.12 0 1.5 1.5 0 0 1 0 2.12l-0.045 0.045a1.24 1.24 0 0 0 -0.247 1.36V6.75a1.24 1.24 0 0 0 1.13 0.75H15.8a1.5 1.5 0 0 1 1.5 1.5 1.5 1.5 0 0 1 -1.5 1.5h-0.0675a1.24 1.24 0 0 0 -1.13 0.75z',
    },
  ],
  translate: [
    { kind: 'path', d: 'M2 4h8M6 2v2M4 4c0 3 2 5 5 6M8 4c0 3-2 5-5 6' },
    { kind: 'path', d: 'M10 16l3-7 3 7M11 14h4' },
  ],
  timeline: [{ kind: 'path', d: 'M2 4h9M5 9h11M2 14h7' }],
  star: [{ kind: 'path', d: 'M9 2l2.1 4.4 4.9.7-3.5 3.4.8 4.8L9 13l-4.3 2.3.8-4.8L2 7.1l4.9-.7z' }],
  // F7 · a given star of the rating: the same outline, filled.
  starFilled: [
    {
      kind: 'path',
      d: 'M9 2l2.1 4.4 4.9.7-3.5 3.4.8 4.8L9 13l-4.3 2.3.8-4.8L2 7.1l4.9-.7z',
      isFilled: true,
    },
    { kind: 'path', d: 'M9 2l2.1 4.4 4.9.7-3.5 3.4.8 4.8L9 13l-4.3 2.3.8-4.8L2 7.1l4.9-.7z' },
  ],
  photo: [
    { kind: 'rect', x: 2, y: 3, width: 14, height: 12, rx: 1.5 },
    { kind: 'circle', cx: 6.5, cy: 7, r: 1.5 },
    { kind: 'path', d: 'M2 13l4-4 3 3 2-2 5 5' },
  ],
  send: [{ kind: 'path', d: 'M2 9l14-6-5 14-2-6z' }],
  mail: [
    { kind: 'rect', x: 2, y: 4, width: 14, height: 10, rx: 1.5 },
    { kind: 'path', d: 'M2 5l7 5 7-5' },
  ],
  drag: [
    { kind: 'path', d: 'M6 4h.01M12 4h.01M6 9h.01M12 9h.01M6 14h.01M12 14h.01', strokeWidth: 2.6 },
  ],
  heart: [
    { kind: 'path', d: 'M9 15S2 11 2 6.5A3.5 3.5 0 0 1 9 5a3.5 3.5 0 0 1 7 1.5C16 11 9 15 9 15z' },
  ],
  chat: [{ kind: 'path', d: 'M2 3h14v9H8l-4 3v-3H2z' }],
  // E8 · «Оригінал», «Закреслити», «Нотатка» (canvas boards NotebookA, NotebookMenu-Soft).
  eye: [
    {
      kind: 'path',
      d: 'M1.5 9s2.7-5.25 7.5-5.25 7.5 5.25 7.5 5.25-2.7 5.25-7.5 5.25S1.5 9 1.5 9z',
    },
    { kind: 'circle', cx: 9, cy: 9, r: 2.25 },
  ],
  strike: [
    { kind: 'path', d: 'M3 9h12' },
    {
      kind: 'path',
      d: 'M12.375 5.625C11.7 4.65 10.5 4.125 9 4.125c-1.8 0-3.15.9-3.15 2.25 0 .6.225 1.05.675 1.425',
    },
    {
      kind: 'path',
      d: 'M5.625 12.375c.675.975 1.875 1.5 3.375 1.5 1.8 0 3.15-.9 3.15-2.25 0-.375-.075-.675-.3-.975',
    },
  ],
  note: [
    { kind: 'path', d: 'M3.75 3h10.5v9H7.5l-3.75 3V3z' },
    { kind: 'path', d: 'M6.75 6.75h4.5M6.75 9h3' },
  ],
  cart: [
    { kind: 'path', d: 'M1.5 2.5h2.5l2 9h8l1.5-6.5H5' },
    { kind: 'circle', cx: 7, cy: 15, r: 1.2 },
    { kind: 'circle', cx: 13, cy: 15, r: 1.2 },
  ],
  book: [
    {
      kind: 'path',
      d: 'M2 3h5a2 2 0 0 1 2 2v11a2 2 0 0 0-2-2H2zM16 3h-5a2 2 0 0 0-2 2v11a2 2 0 0 1 2-2h5z',
    },
  ],
  home: [{ kind: 'path', d: 'M2 8l7-6 7 6v8H11v-5H7v5H2z' }],
  user: [
    { kind: 'circle', cx: 9, cy: 6, r: 3.5 },
    { kind: 'path', d: 'M2.5 16.5a6.5 6.5 0 0 1 13 0' },
  ],
  sound: [
    { kind: 'path', d: 'M3 7h3l4-3v10l-4-3H3z' },
    { kind: 'path', d: 'M13 6a4 4 0 0 1 0 6' },
  ],
  off: [
    { kind: 'path', d: 'M3 7h3l4-3v10l-4-3H3z' },
    { kind: 'path', d: 'M12.5 7l4 4M16.5 7l-4 4' },
  ],
  timer: [
    { kind: 'circle', cx: 9, cy: 10, r: 6 },
    { kind: 'path', d: 'M9 7v3M7 2h4' },
  ],
  paste: [
    { kind: 'rect', x: 4, y: 3, width: 10, height: 13, rx: 1.5 },
    { kind: 'path', d: 'M7 2h4v2.5H7z' },
  ],
  // E1 «З PDF» (owner request 11.12.2026; not on the canvas): a page with a folded corner and a
  // solid label band across it.
  pdf: [
    { kind: 'path', d: 'M4 2h7l4 4v10H4z' },
    { kind: 'path', d: 'M11 2v4h4' },
    {
      kind: 'path',
      d: 'M3 9h9a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z',
      isFilled: true,
    },
  ],
  // Sign-in marks from the A4 canvas.
  apple: [
    {
      kind: 'path',
      d: 'M12.4 9.6c0-1.9 1.6-2.8 1.6-2.8-.9-1.3-2.3-1.5-2.8-1.5-1.2-.1-2.3.7-2.9.7s-1.5-.7-2.5-.7C4.5 5.3 3 6.5 3 9c0 3 2.1 6.5 3.4 6.5.7 0 1.2-.5 2.2-.5s1.4.5 2.2.5c1.4 0 2.6-2.8 2.9-3.7-.1 0-1.3-.6-1.3-2.2zM10.7 4c.5-.6.9-1.5.8-2.3-.7 0-1.6.5-2.1 1.1-.5.5-.9 1.4-.8 2.2.8.1 1.6-.4 2.1-1z',
      isFilled: true,
    },
  ],
  google: [{ kind: 'path', d: 'M15 9H9.5M15 9a6 6 0 1 1-1.8-4.3', strokeWidth: 2.2 }],
} as const satisfies Record<string, readonly GlyphElement[]>;

export type IconName = keyof typeof GLYPHS;
