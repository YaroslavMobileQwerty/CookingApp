import { Pressable, View } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';

import styles from './styles';
import type { CardProps } from './types';

// A card glued onto the paper: outline, radius 6, hard paper shadow.
export const Card = ({ children, onPress, accessibilityLabel, testID }: CardProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();

  const variantStyles = styles.useVariants({ isPressed });

  if (!onPress) {
    return (
      <View style={variantStyles.card} testID={testID}>
        {children}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.card}
      testID={testID}
    >
      {children}
    </Pressable>
  );
};
