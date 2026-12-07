import type { DishInk } from '~/shared/ui/styles/intent';

export interface StripDish {
  recipeId: string;
  title: string;
  ink: DishInk;
}

export interface DishStripProps {
  dishes: StripDish[];
  // «Додати ще страву» is gone when there are three dishes.
  canAdd: boolean;
  onAdd: () => void;
  onRemove: (recipeId: string) => void;
}
