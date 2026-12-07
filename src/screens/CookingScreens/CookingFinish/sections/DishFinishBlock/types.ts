import type { CookedPhoto } from '~/shared/store/history';
import type { DishInk } from '~/shared/ui/styles/intent';

export interface DishFinishBlockProps {
  recipeId: string;
  // Shown over the block only when several dishes were cooked.
  title?: string;
  ink: DishInk;
  rating: number | undefined;
  photo: CookedPhoto | undefined;
  // The last note written here, in place of the placeholder.
  note: string | undefined;
  onRate: (rating: number) => void;
  onPhoto: () => void;
  onNote: () => void;
  onShare: () => void;
}
