import { Text } from 'react-native';

import type { DishInk } from '~/shared/ui/styles/intent';

import styles, { MAX_FONT_SIZE_MULTIPLIER } from './styles';
import type { StyledTextProps } from './types';

const INK_TONE = {
  first: 'inkFirst',
  second: 'inkSecond',
  third: 'inkThird',
  none: 'inkNone',
} as const satisfies Record<DishInk, string>;

export const StyledText = ({
  variant,
  children,
  semibold = false,
  bold = false,
  secondary = false,
  accent = false,
  onAccent = false,
  onInverse = false,
  accentOnInverse = false,
  success = false,
  danger = false,
  ink,
  isCentered = false,
  isStruckThrough = false,
  isLifted = false,
  numberOfLines,
  accessibilityRole,
  accessibilityLabel,
  testID,
  onPress,
}: StyledTextProps) => {
  const intent =
    (secondary && 'secondary') ||
    (accent && 'accent') ||
    (onAccent && 'onAccent') ||
    (onInverse && 'onInverse') ||
    (accentOnInverse && 'accentOnInverse') ||
    (success && 'success') ||
    (danger && 'danger') ||
    'primary';

  const variantStyles = styles.useVariants({
    variant,
    weight: (bold && 'bold') || (semibold && 'semibold') || 'regular',
    tone: ink ? INK_TONE[ink] : intent,
    isCentered,
    isStruckThrough,
    isLifted,
  });

  return (
    <Text
      style={variantStyles.text}
      numberOfLines={numberOfLines}
      maxFontSizeMultiplier={MAX_FONT_SIZE_MULTIPLIER}
      accessibilityRole={accessibilityRole}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      {children}
    </Text>
  );
};
