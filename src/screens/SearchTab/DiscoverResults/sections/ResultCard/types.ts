import type { ProcessGroup } from '~/domain/cooking/process';

export interface ResultCardProps {
  recipeId: string;
  title: string;
  meta: string;
  process: ProcessGroup;
  coverPhoto?: string;
  coverBlurhash?: string;
  // Names of what is not at home; empty when everything is.
  missing: string[];
  onOpen: () => void;
  onAddMissing: (recipeId: string) => void;
}
