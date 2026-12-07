export interface CoverSheetProps {
  isOpen: boolean;
  recipes: readonly { id: string; title: string }[];
  onPickRecipe: (recipeId: string) => void;
  onPickGallery: () => void;
  onDismiss: () => void;
}
