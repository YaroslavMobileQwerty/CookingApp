export interface IngredientMenuSheetProps {
  isOpen: boolean;
  isOptional: boolean;
  onToggleOptional: (isOptional: boolean) => void;
  onDismiss: () => void;
}
