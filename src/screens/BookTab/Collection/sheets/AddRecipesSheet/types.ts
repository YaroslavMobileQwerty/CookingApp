export interface AddRecipesSheetProps {
  isOpen: boolean;
  // Recipes of the book that are not in the collection yet.
  recipes: readonly { id: string; title: string }[];
  onAdd: (recipeIds: string[]) => void;
  onDismiss: () => void;
}
