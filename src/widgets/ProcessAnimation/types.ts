import type { DishInk } from '~/shared/ui/styles/intent';
import type { ProcessName } from '~/widgets/ProcessIcon/icons';
import type { ProcessIconTone } from '~/widgets/ProcessIcon/types';

// waiting: not started; running: the process goes on (its scene; «інше» sways); attention: a reminder or a
// ringing timer (a pulse); done: still.
export type ProcessState = 'waiting' | 'running' | 'attention' | 'done';

export interface ProcessAnimationProps {
  process: ProcessName;
  state: ProcessState;
  size: number;
  ink?: DishInk;
  tone?: ProcessIconTone;
  testID?: string;
}
