import type { DishInk } from '~/shared/ui/styles/intent';

export interface NoteDish {
  recipeId: string;
  title: string;
  ink: DishInk;
}

export interface CookingNoteSheetProps {
  isOpen: boolean;
  // The session's dishes; chips over the field appear when there are several.
  dishes: NoteDish[];
  // Selected when the sheet opens: the dish whose step was last.
  initialRecipeId: string;
  onSave: (recipeId: string, text: string) => void;
  onDismiss: () => void;
}
