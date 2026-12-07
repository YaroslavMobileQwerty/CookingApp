import type { DishInk } from '~/shared/ui/styles/intent';
import type { ProcessName } from '~/widgets/ProcessIcon/icons';

// waiting: not started; running: the process goes on (a slow sway); attention: a reminder or a
// ringing timer (a pulse); done: still.
export type ProcessState = 'waiting' | 'running' | 'attention' | 'done';

export interface ProcessAnimationProps {
  process: ProcessName;
  state: ProcessState;
  size: number;
  ink?: DishInk;
  testID?: string;
}
