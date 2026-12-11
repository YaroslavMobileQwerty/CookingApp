export interface ServingsSheetProps {
  isOpen: boolean;
  servings: number;
  onChange: (servings: number) => void;
  onDismiss: () => void;
}
