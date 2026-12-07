import type { ProcessGroup } from '~/domain/cooking/process';

export interface ContinueCard {
  recipeId: string;
  title: string;
  // «1 год 20 хв».
  meta: string;
  process: ProcessGroup;
}

export interface ContinueStripProps {
  cards: ContinueCard[];
  onOpen: (recipeId: string, position: number) => void;
  onRemove: (recipeId: string) => void;
}
