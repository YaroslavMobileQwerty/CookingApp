import type { Ingredient } from '~/domain/recipe/types';

export interface StepIngredientsSheetProps {
  isOpen: boolean;
  ingredients: Ingredient[];
  selected: string[];
  onToggle: (ingredientId: string, isSelected: boolean) => void;
  onDismiss: () => void;
}
