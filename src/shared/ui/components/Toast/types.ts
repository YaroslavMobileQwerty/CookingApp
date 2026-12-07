export interface ToastProps {
  message: string;
  // «Скасувати», «Відкрити». A toast with an action stays 5 s (forms-sheets-icons.mdc).
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}
