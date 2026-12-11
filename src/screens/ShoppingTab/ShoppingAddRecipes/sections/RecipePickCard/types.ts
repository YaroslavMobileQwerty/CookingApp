import type { ProcessGroup } from '~/domain/cooking/process';

// The servings of a chosen recipe, display-ready.
export interface PickServings {
  value: number;
  // «4 порції», under the number.
  caption: string;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}

export interface RecipePickCardProps {
  id: string;
  title: string;
  // «25 хв»; none when the time is not known.
  meta?: string;
  process: ProcessGroup;
  coverPhoto?: string;
  coverBlurhash?: string;
  // Present while the recipe is chosen.
  servings?: PickServings;
  onToggle: () => void;
  onOpen: () => void;
}
