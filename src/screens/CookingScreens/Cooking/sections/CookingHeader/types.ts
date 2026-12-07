import type { DishInk } from '~/shared/ui/styles/intent';

export interface CookingHeaderProps {
  title: string;
  // With several dishes: the current step's dish, in its ink, and «страва 2 з 3».
  ink?: DishInk;
  dishCaption?: string;
  onClose: () => void;
  // Absent in a timers-only session: it has no steps to list.
  onPlan?: () => void;
}
