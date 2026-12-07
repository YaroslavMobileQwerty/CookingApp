import type { ReactNode } from 'react';
import type { TextProps } from 'react-native';

import type { DishInk } from '~/shared/ui/styles/intent';
import type { AppTheme } from '~/shared/ui/styles/theme';

export type TextVariant = keyof AppTheme['typography'];

export interface StyledTextProps extends Pick<
  TextProps,
  'numberOfLines' | 'accessibilityRole' | 'accessibilityLabel' | 'testID' | 'onPress'
> {
  variant: TextVariant;
  children: ReactNode;
  // At most one weight.
  semibold?: boolean;
  bold?: boolean;
  // At most one intent; `ink` (a dish's colour) wins over all of them.
  secondary?: boolean;
  accent?: boolean;
  onAccent?: boolean;
  // On the graphite surface of a toast or a selected segment.
  onInverse?: boolean;
  accentOnInverse?: boolean;
  success?: boolean;
  danger?: boolean;
  ink?: DishInk;
  isCentered?: boolean;
  isStruckThrough?: boolean;
  // Lifts the text to the optical middle of its line, for text next to an icon or alone in a
  // button or chip (docs/09-design-system.md, «Іконка поруч із текстом»).
  isLifted?: boolean;
}
