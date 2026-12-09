import type { QuickTimerProcess } from '~/domain/cooking/quickTimer';

export interface QuickTimerStart {
  process: QuickTimerProcess;
  // The process name: the timer's name in the block and in the notification.
  label: string;
  durationSec: number;
}

export interface QuickTimerSheetProps {
  isOpen: boolean;
  onProcessSelect: (process: QuickTimerProcess) => void;
  onPresetTap: (durationSec: number) => void;
  onStart: (timer: QuickTimerStart) => void;
  onDismiss: () => void;
}
