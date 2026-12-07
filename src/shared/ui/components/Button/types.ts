import type { IconName } from '~/shared/ui/icons/glyphs';
import type { DishInk } from '~/shared/ui/styles/intent';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'lg' | 'md';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  // A primary button can be written in a dish's ink (the step action in a multi-dish session).
  ink?: DishInk;
  isDisabled?: boolean;
  // Waiting for the server: a spinner replaces the label and presses are blocked.
  isLoading?: boolean;
  accessibilityHint?: string;
  testID?: string;
}
