import type { DishInk } from '~/shared/ui/styles/intent';

export interface TimelineBar {
  id: string;
  startSec: number;
  endSec: number;
  isDone: boolean;
}

// One cookware or zone of one dish.
export interface TimelineRow {
  id: string;
  label: string;
  ink: DishInk;
  bars: TimelineBar[];
}

export interface RecipePlanTimelineProps {
  rows: TimelineRow[];
  totalSec: number;
  testID?: string;
}
