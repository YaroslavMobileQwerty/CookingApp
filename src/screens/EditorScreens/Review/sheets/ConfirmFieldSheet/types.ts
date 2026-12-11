export interface ConfirmFieldSheetProps {
  isOpen: boolean;
  // What the planner set, as shown in the row.
  valueText: string;
  note?: string;
  // The field is a timer: the «Таймер» switch and, when on, the time.
  isDuration: boolean;
  // The step's timer in seconds; none when the step has none.
  durationSec?: number;
  // The timer as confirmed, in seconds, for a timer field (none: no timer).
  onConfirm: (durationSec: number | undefined) => void;
  onDismiss: () => void;
}
