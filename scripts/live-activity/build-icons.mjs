// Writes the process icons the Live Activity draws (F9, docs/06-interactions/F-cooking.md) to
// assets/live-activity/icons, from the app's own drawings in src/widgets/ProcessIcon/icons.ts.
// The widget runs apart from the app and cannot draw SVG paths, so each icon goes into the
// widget's asset catalog (plugins/withLiveActivityAssets.js) as black layers the layout tints:
//   <process>-fill    the shapes filled with the dish's ink
//   <process>-line    the outline and the details
//   <process>-detail  a detail drawn over the fill (the clock's hands), where an icon has one
//
// Run after changing icons.ts:  node scripts/live-activity/build-icons.mjs
// (Node 24 reads the .ts file itself.)

import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PROCESS_ICONS } from '../../src/widgets/ProcessIcon/icons.ts';

const GRID = 56;
// The stroke of the F9 mock-up: the icons are drawn small there, so a little heavier than the
// 3.4 of the app's lists.
const STROKE_WIDTH = 4;
// The oven fills its whole square and touched the timer ring; the others have air around them.
const SCALE = { oven: 0.8 };

const OUT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../assets/live-activity/icons',
);

const shape = (element, paint) => {
  switch (element.kind) {
    case 'path':
      return `<path d="${element.d}" ${paint}/>`;
    case 'circle':
      return `<circle cx="${element.cx}" cy="${element.cy}" r="${element.r}" ${paint}/>`;
    case 'rect':
      return `<rect x="${element.x}" y="${element.y}" width="${element.width}" height="${element.height}" rx="${element.rx}" ${paint}/>`;
  }
};

const FILL = 'fill="#000000"';
const LINE = `fill="none" stroke="#000000" stroke-width="${STROKE_WIDTH}" stroke-linecap="round" stroke-linejoin="round"`;

const svg = (process, body) => {
  const side = GRID / (SCALE[process] ?? 1);
  const origin = (GRID - side) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${GRID}" height="${GRID}" viewBox="${origin} ${origin} ${side} ${side}">${body.join('')}</svg>\n`;
};

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

for (const [process, elements] of Object.entries(PROCESS_ICONS)) {
  const layers = {
    fill: elements.filter(element => element.hasFill).map(element => shape(element, FILL)),
    line: elements.filter(element => !element.isOnFill).map(element => shape(element, LINE)),
    detail: elements.filter(element => element.isOnFill).map(element => shape(element, LINE)),
  };
  for (const [layer, body] of Object.entries(layers)) {
    if (body.length === 0) continue;
    await writeFile(path.join(OUT, `process-${process}-${layer}.svg`), svg(process, body));
  }
}
