export type ChipTone = 'accent' | 'ink';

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
  accessibilityLabel?: string;
}

// An ingredient mention on a step: not pressable.
export interface DashedChipProps extends ChipBase {
  variant: 'dashed';
}

export type ChipProps = SelectChipProps | DashedChipProps;
