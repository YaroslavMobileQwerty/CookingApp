import type { DishInk } from '~/shared/ui/styles/intent';

export interface StripDish {
  recipeId: string;
  title: string;
  ink: DishInk;
}

export interface DishStripProps {
  dishes: StripDish[];
  onRemove: (recipeId: string) => void;
}
