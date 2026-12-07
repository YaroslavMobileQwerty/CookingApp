export interface CookingExitSheetProps {
  isOpen: boolean;
  // Timers still counting or ringing.
  timersRunning: number;
  onMinimize: () => void;
  onFinish: () => void;
  onDismiss: () => void;
}
