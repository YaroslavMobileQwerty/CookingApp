import type { DishInk } from '~/shared/ui/styles/intent';

export interface ProgressBarProps {
  // Share done, from 0 to 1.
  progress: number;
  ink?: DishInk;
  // Read instead of a bare percentage, e.g. «Крок 3 з 6».
  accessibilityLabel?: string;
  testID?: string;
}
