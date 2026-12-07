import type { DishInk } from '~/shared/ui/styles/intent';

export interface ProgressDotsProps {
  total: number;
  // Index of the active step, from 0. Steps before it are done.
  current: number;
  ink?: DishInk;
  // Read instead of the bare position, e.g. «Крок 3 з 6».
  accessibilityLabel?: string;
  testID?: string;
}

export type DotState = 'done' | 'active' | 'future';
