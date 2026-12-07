export interface BookCollectionTile {
  id: string;
  name: string;
  // «3 рецепти».
  count: string;
}

export interface BookCollectionsProps {
  collections: readonly BookCollectionTile[];
  onOpen: (collectionId: string) => void;
  onCreate: () => void;
}
