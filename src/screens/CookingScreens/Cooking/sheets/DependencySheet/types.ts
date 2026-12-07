export interface DependencySheetProps {
  isOpen: boolean;
  // «Омлет ще на таймері — 02:10».
  title: string;
  onStopTimer: () => void;
  onLetRun: () => void;
  onDismiss: () => void;
}
