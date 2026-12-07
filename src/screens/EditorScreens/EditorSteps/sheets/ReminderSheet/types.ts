import type { StepReminder } from '~/domain/recipe/types';

export interface ReminderSheetProps {
  isOpen: boolean;
  reminder: StepReminder | undefined;
  // `undefined` is «Без нагадування».
  onSet: (reminder: StepReminder | undefined) => void;
  onDismiss: () => void;
}
