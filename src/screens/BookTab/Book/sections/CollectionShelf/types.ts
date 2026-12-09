import type { ProcessGroup } from '~/domain/cooking/process';

export interface ShelfCollection {
  id: string;
  name: string;
  // «5 рецептів».
  count: string;
  // The chosen photo or the cover recipe's photo; the cover recipe's process stands in without one.
  coverPhoto?: string;
  process: ProcessGroup;
}

export interface CollectionShelfProps {
  collections: readonly ShelfCollection[];
  onOpen: (collectionId: string) => void;
}
