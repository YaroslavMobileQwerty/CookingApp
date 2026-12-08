import type { DishInk } from '~/shared/ui/styles/intent';

import type { ProcessName } from './icons';

// `onAccent`: drawn on an accent tile, so the shape is filled with `icon.onFill`.
// `lineOnAccent`: drawn straight on the accent blue, a white outline over a faint white fill.
export type ProcessIconTone = 'default' | 'onAccent' | 'lineOnAccent';

export interface ProcessIconProps {
  process: ProcessName;
  size?: number;
  tone?: ProcessIconTone;
  // The dish's ink fills the shape (F2 · «Чорнило страви»); the accent blue when absent.
  ink?: DishInk;
  testID?: string;
}
