import type { ReactNode } from 'react';

import type { DishInk } from '~/shared/ui/styles/intent';

export interface RingProgressProps {
  // Share done, 0 to 1. Values outside are clamped.
  progress: number;
  size: number;
  thickness: number;
  ink?: DishInk;
  // Drawn in the white centre (the process icon).
  children?: ReactNode;
  testID?: string;
}
