import type { ProcessGroup } from '~/domain/cooking/process';

export interface RecipeHit {
  id: string;
  title: string;
  // The recipe's `coverPhoto`; its main process stands in without one.
  coverPhoto?: string;
  process: ProcessGroup;
  // Its ingredients are already in the list: a filled check, and it is not added again.
  isAdded: boolean;
}

export interface RecipeHitsProps {
  hits: readonly RecipeHit[];
  // The photo and the title: D1.
  onOpen: (hit: RecipeHit) => void;
  // The check on the right: the ingredients go into the list.
  onAdd: (hit: RecipeHit) => void;
  testID?: string;
}
