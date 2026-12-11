import type { DiscoverDishType } from '~/domain/discover/moods';

export interface DishTile {
  dishType: DiscoverDishType;
  label: string;
  isSelected: boolean;
}

export interface DishTilesProps {
  tiles: DishTile[];
  onToggle: (dishType: DiscoverDishType) => void;
}
