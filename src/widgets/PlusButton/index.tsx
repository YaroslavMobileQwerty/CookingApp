import { Pressable } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';
import { Icon } from '~/shared/ui/icons/Icon';

import styles, { PLUS_GLYPH } from './styles';
import type { PlusButtonProps } from './types';

// The round blue «+» that adds something to the screen it floats over: a product on G1, a dish
// on F1. The screen places it; the button is only the circle.
export const PlusButton = ({ accessibilityLabel, onPress, testID }: PlusButtonProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isPressed });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.button}
      testID={testID}
    >
      <Icon name="plus" size={PLUS_GLYPH} intent="onAccent" />
    </Pressable>
  );
};
