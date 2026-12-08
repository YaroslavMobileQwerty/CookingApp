import type { AppTheme } from '~/shared/ui/styles/theme';
import type { DishInk } from '~/shared/ui/styles/intent';

import type { ProcessIconTone } from './types';

export interface ProcessColors {
  // The outline.
  line: string;
  // The shape under the outline.
  fill: string;
  // Details drawn over the fill.
  detail: string;
  // Flames under the cookware (ProcessAnimation).
  flame: string;
}

// The colours of a process icon for its tone (docs/09-design-system.md, «Іконки процесів»).
export const processColors = (
  theme: AppTheme,
  tone: ProcessIconTone,
  ink: DishInk | undefined,
): ProcessColors => {
  const inkColor = ink ? theme.colors.recipe[ink] : theme.colors.icon.fill;
  switch (tone) {
    case 'onAccent':
      // Details over the fill take the opposite colour, so they stay visible on either tone.
      return {
        line: theme.colors.icon.stroke,
        fill: theme.colors.icon.onFill,
        detail: inkColor,
        flame: theme.colors.icon.onFill,
      };
    case 'lineOnAccent':
      return {
        line: theme.colors.icon.onFill,
        fill: theme.colors.icon.onAccentTint,
        detail: theme.colors.icon.onFill,
        flame: theme.colors.icon.onFill,
      };
    default:
      return {
        line: theme.colors.icon.stroke,
        fill: inkColor,
        detail: theme.colors.icon.onFill,
        flame: inkColor,
      };
  }
};
