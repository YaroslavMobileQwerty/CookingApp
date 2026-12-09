import type { IconName } from '~/shared/ui/icons/glyphs';

export interface IconButtonProps {
  icon: IconName;
  // Required: the button has no visible text.
  accessibilityLabel: string;
  onPress: () => void;
  // `sm` is a 32 pt circle with the touch area still 44 pt, for «×» in a sheet's corner; `xs` is a
  // 28 pt one, for «×» on a card's photo (B1 «Продовжити»).
  size?: IconButtonSize;
  isDisabled?: boolean;
  // A toggle that is on (D1 «Закладка» of a saved recipe): the glyph turns accent and screen
  // readers hear «selected».
  isSelected?: boolean;
  // The glyph drawn while `isSelected`: a filled twin of `icon` («bookmarkFilled»).
  selectedIcon?: IconName;
  // Drawn on a photo (B1 «Продовжити» «×», the photo viewer): no paper shadow, which reads as a
  // light strip under the circle there.
  isOverPhoto?: boolean;
  testID?: string;
}

export type IconButtonSize = 'md' | 'sm' | 'xs';
