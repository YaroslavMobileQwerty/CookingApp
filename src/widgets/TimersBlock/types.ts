import type { TimerItem } from '~/widgets/TimerCard/types';

export interface TimersBlockProps {
  // In start order; the block never re-sorts them (cards must not jump under a finger).
  timers: TimerItem[];
  isExpanded: boolean;
  onTimerPress: (timer: TimerItem) => void;
  onTimerLongPress: (timer: TimerItem) => void;
  testID?: string;
}
