import type { DishInk } from '~/shared/ui/styles/intent';
import type { ProcessName } from '~/widgets/ProcessIcon/icons';

export type TimerStatus = 'running' | 'ringing' | 'done';

// One timer of the block, as the screen derives it from the session and `now`.
export interface TimerItem {
  stepId: string;
  // The handwritten label: «макарони».
  label: string;
  // What the ringing timer says: the step's `ringLabel` or the app's «Готово!».
  call: string;
  ink: DishInk;
  process: ProcessName;
  status: TimerStatus;
  remainingSec: number;
  overdueSec: number;
  // Share of the time gone, 0 to 1.
  progress: number;
  // A reminder shown for 20 s («помішай»).
  hint?: string;
}

export interface TimerCardProps {
  timer: TimerItem;
  onPress: () => void;
  onLongPress?: () => void;
  testID?: string;
}
