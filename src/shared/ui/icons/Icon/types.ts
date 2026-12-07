import type { DishInk, TextIntent } from '~/shared/ui/styles/intent';

import type { IconName } from '~/shared/ui/icons/glyphs';

export interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  intent?: TextIntent;
  // Overrides `intent` with a dish's ink.
  ink?: DishInk;
  // Icons are decorative unless they carry meaning on their own.
  accessibilityLabel?: string;
  testID?: string;
}
