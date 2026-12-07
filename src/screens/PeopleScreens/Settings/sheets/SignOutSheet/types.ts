export interface SignOutSheetProps {
  isOpen: boolean;
  // Signing out is under way: «Вийти» shows a spinner.
  isBusy: boolean;
  onConfirm: () => void;
  // «Скасувати», swipe or a scrim tap: nothing happens.
  onDismiss: () => void;
}
