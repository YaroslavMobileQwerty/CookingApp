import type { QuickTimerProcess } from '~/domain/cooking/quickTimer';

export interface QuickTimerStart {
  process: QuickTimerProcess;
  // The typed name, or the process name when the field was left empty.
  label: string;
  durationSec: number;
  hasCustomName: boolean;
}

export interface QuickTimerSheetProps {
  isOpen: boolean;
  onProcessSelect: (process: QuickTimerProcess) => void;
  onPresetTap: (durationSec: number) => void;
  onStart: (timer: QuickTimerStart) => void;
  onDismiss: () => void;
}
