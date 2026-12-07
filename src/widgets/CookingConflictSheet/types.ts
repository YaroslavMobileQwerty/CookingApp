export interface CookingConflictSheetProps {
  isOpen: boolean;
  // The dish (or dishes) already cooking: «Борщ».
  activeTitle: string;
  onReturn: () => void;
  // Called after the confirmation step.
  onReplace: () => void;
  onDismiss: () => void;
}
