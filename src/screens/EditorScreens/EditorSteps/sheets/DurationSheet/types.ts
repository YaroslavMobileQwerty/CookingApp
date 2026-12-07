export interface DurationSheetProps {
  isOpen: boolean;
  durationSec: number | undefined;
  // `undefined` is «Без таймера».
  onSet: (durationSec: number | undefined) => void;
  onDismiss: () => void;
}
