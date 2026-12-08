import { existsSync, readdirSync, readFileSync } from 'fs';
import path from 'path';

import type { LiveActivityTimer } from '~/domain/cooking/view';
import { cookingActivityProps } from '~/shared/services/liveActivity';
import { PROCESS_ICONS } from '~/widgets/ProcessIcon/icons';

// F9 · «Live Activity iOS» draws these icons from files: scripts/live-activity/build-icons.mjs
// writes them from `icons.ts`, and the widget target carries them. A drawing changed without
// running the script would leave the lock screen with the old one.
const ICONS = path.join(__dirname, '../../../../assets/live-activity/icons');
const PROCESSES = Object.keys(PROCESS_ICONS) as (keyof typeof PROCESS_ICONS)[];

const layer = (process: string, name: string) => {
  const file = path.join(ICONS, `process-${process}-${name}.svg`);
  return existsSync(file) ? readFileSync(file, 'utf8') : null;
};

const mark = (element: (typeof PROCESS_ICONS)[keyof typeof PROCESS_ICONS][number]) => {
  switch (element.kind) {
    case 'path':
      return `d="${element.d}"`;
    case 'circle':
      return `cx="${element.cx}" cy="${element.cy}" r="${element.r}"`;
    case 'rect':
      return `x="${element.x}" y="${element.y}" width="${element.width}" height="${element.height}"`;
  }
};

const timer = (process: LiveActivityTimer['process']): LiveActivityTimer => ({
  stepId: 'step',
  label: 'яйця',
  dish: undefined,
  ink: 'first',
  process,
  startedAt: 0,
  endsAt: 60_000,
  isRinging: false,
});

describe('Live Activity icons', () => {
  it('has no file for a process the app does not draw', () => {
    const drawn = new Set(readdirSync(ICONS).map(file => file.split('-')[1]));

    expect([...drawn].sort()).toEqual([...PROCESSES].sort());
  });

  it.each(PROCESSES)('%s matches the drawing in the app', process => {
    const elements = PROCESS_ICONS[process];
    const fill = layer(process, 'fill');
    const line = layer(process, 'line');
    const detail = layer(process, 'detail');

    elements.forEach(element => {
      const isOnFill = 'isOnFill' in element && element.isOnFill;
      if ('hasFill' in element && element.hasFill) expect(fill).toContain(mark(element));
      expect(isOnFill ? detail : line).toContain(mark(element));
    });
    expect(detail !== null).toBe(elements.some(element => 'isOnFill' in element));
    // The layout asks for the detail layer only where the props say there is one.
    const [shown] = cookingActivityProps({ timers: [timer(process)], step: null }).timers;
    expect(shown?.hasDetail).toBe(detail !== null);
  });
});
