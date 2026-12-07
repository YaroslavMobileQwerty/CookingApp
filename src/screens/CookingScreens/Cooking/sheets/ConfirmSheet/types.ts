export interface ConfirmSheetProps {
  code: string;
  isOpen: boolean;
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onDismiss: () => void;
  testID?: string;
}
