import type { RecipeCategory } from '~/domain/recipe/draft';

export interface CategorySheetProps {
  isOpen: boolean;
  selected: RecipeCategory | undefined;
  onSelect: (category: RecipeCategory) => void;
  onDismiss: () => void;
}
