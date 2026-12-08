import type { BookSection } from '~/domain/book/types';

export interface BookCollectionChip {
  id: string;
  name: string;
  // «3 рецепти», for screen readers.
  count: string;
}

export interface BookFiltersProps {
  sections: readonly { value: BookSection; label: string }[];
  selected: BookSection;
  onSelect: (section: BookSection) => void;
  // After the sections, in the same row: the collections, then «+ Колекція».
  collections: readonly BookCollectionChip[];
  onOpenCollection: (collectionId: string) => void;
  onCreateCollection: () => void;
  onSort: () => void;
}
