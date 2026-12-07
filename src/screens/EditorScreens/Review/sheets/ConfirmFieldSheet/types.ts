export interface ConfirmFieldSheetProps {
  isOpen: boolean;
  // What the planner set, as shown in the row.
  valueText: string;
  note?: string;
  // Duration in whole minutes when the field is a timer; other fields are confirmed as they are.
  minutes?: number;
  // `minutes` is the corrected duration, when it was editable.
  onConfirm: (minutes: number | undefined) => void;
  onDismiss: () => void;
}
