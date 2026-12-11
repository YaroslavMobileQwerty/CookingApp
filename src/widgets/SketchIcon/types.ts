import type { DishInk } from '~/shared/ui/styles/intent';

import type { SketchName } from './art';

export interface SketchIconProps {
  art: SketchName;
  size: number;
  // The dish ink fills the shapes (the entry cards of C3); the accent blue when absent.
  ink?: DishInk;
  testID?: string;
}
