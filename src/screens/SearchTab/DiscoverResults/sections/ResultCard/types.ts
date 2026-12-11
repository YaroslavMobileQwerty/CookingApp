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
  // A rule above every row but the first.
  hasDivider: boolean;
  // Its missing products are already in the shopping list (not yet bought): the cart is ticked.
  isInShopping: boolean;
  onOpenShopping: () => void;
  onOpen: () => void;
  onAddMissing: (recipeId: string) => void;
}
