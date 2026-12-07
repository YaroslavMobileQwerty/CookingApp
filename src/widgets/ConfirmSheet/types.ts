export interface ConfirmSheetProps {
  code: string;
  isOpen: boolean;
  // Names what is lost: «Видалити назавжди?».
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onDismiss: () => void;
  testID?: string;
}
