import type { DishInk } from '~/shared/ui/styles/intent';

import type { ProcessName } from './icons';

export interface ProcessIconProps {
  process: ProcessName;
  size?: number;
  // `onAccent`: drawn on an accent tile, so the shape is filled with `icon.onFill`.
  tone?: 'default' | 'onAccent';
  // The dish's ink fills the shape (F2 · «Чорнило страви»); the accent blue when absent.
  ink?: DishInk;
  testID?: string;
}
