import type { Recipe } from '~/domain/recipe/types';

export interface AddRecipeSheetProps {
  isOpen: boolean;
  // «Додати страву» on F1 by default; B1 «Почати готування» names its own.
  title?: string;
  recipes: Recipe[];
  inSession: ReadonlySet<string>;
  onPick: (recipe: Recipe) => void;
  onDismiss: () => void;
}
