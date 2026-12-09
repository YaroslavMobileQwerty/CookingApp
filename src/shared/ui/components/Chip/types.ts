import type { ReactNode } from 'react';

import type { IconName } from '~/shared/ui/icons/glyphs';

// outline: selected keeps the paper and turns the outline and text blue — a value that is set (E4).
export type ChipTone = 'accent' | 'ink' | 'outline';

interface ChipBase {
  label: string;
  testID?: string;
}

// A filter or option: toggles on press. Selected chips fill with blue, or graphite for
// exclusions («не їм») and section filters.
export interface SelectChipProps extends ChipBase {
  variant?: 'select';
  isSelected: boolean;
  onPress: () => void;
  tone?: ChipTone;
  isDisabled?: boolean;
  // C1 · an active filter above the results: selected, with «×» in place of the tick; a press
  // takes the filter off. `accessibilityLabel` then says so («Прибрати фільтр «до 30 хв»»).
  isRemovable?: boolean;
  // H1 · a collection or «+ Колекція» in the section row: a press opens something instead of
  // toggling, so screen readers hear a button, not a checkbox.
  isAction?: boolean;
  // A glyph before the label, in place of the tick (E4 «Фото», «Де», «Тривалість»).
  icon?: IconName;
  // A drawing before the label that the kit does not own, in place of `icon` (E4 «Де»: the
  // place's process icon, the same one as in the «Де» sheet). Decorative.
  leading?: ReactNode;
  accessibilityLabel?: string;
}

// An ingredient mention on a step: not pressable.
export interface DashedChipProps extends ChipBase {
  variant: 'dashed';
}

export type ChipProps = SelectChipProps | DashedChipProps;
