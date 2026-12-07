import type { IconName } from '~/shared/ui/icons/glyphs';

export interface IconButtonProps {
  icon: IconName;
  // Required: the button has no visible text.
  accessibilityLabel: string;
  onPress: () => void;
  // `sm` is a 32 pt circle with the touch area still 44 pt, for «×» in a sheet's corner.
  size?: IconButtonSize;
  isDisabled?: boolean;
  // A toggle that is on (D1 «Закладка» of a saved recipe): the glyph turns accent and screen
  // readers hear «selected».
  isSelected?: boolean;
  testID?: string;
}

export type IconButtonSize = 'md' | 'sm';
