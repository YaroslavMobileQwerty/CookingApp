export interface CollectionPickerItem {
  id: string;
  name: string;
  // The recipe is already in it.
  hasRecipe: boolean;
}

export interface CollectionPickerSheetProps {
  isOpen: boolean;
  collections: readonly CollectionPickerItem[];
  onPick: (collectionId: string) => void;
  // «Нова колекція»: creates it with this name and adds the recipe.
  onCreate: (name: string) => void;
  onDismiss: () => void;
}
