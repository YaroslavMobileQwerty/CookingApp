import { Pressable } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { usePressed } from '~/shared/hooks/usePressed';
import { Icon } from '~/shared/ui/icons/Icon';

import styles from './styles';
import type { IconButtonProps } from './types';

export const IconButton = ({
  icon,
  accessibilityLabel,
  onPress,
  size = 'md',
  isDisabled = false,
  isSelected,
  selectedIcon,
  testID,
}: IconButtonProps) => {
  const { theme } = useUnistyles();
  const { isPressed, onPressIn, onPressOut } = usePressed();

  const variantStyles = styles.useVariants({
    size,
    isPressed: isPressed && !isDisabled,
    isDisabled,
  });
  const isSmall = size === 'sm';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled, selected: isSelected }}
      disabled={isDisabled}
      // (44 − 32) / 2 = 6 per side would do; the next step up keeps the target above 44 pt.
      hitSlop={isSmall ? theme.hitSlop.md : undefined}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.button}
      testID={testID}
    >
      <Icon
        name={isSelected && selectedIcon ? selectedIcon : icon}
        size={isSmall ? theme.metrics.iconButtonSmGlyph : undefined}
        intent={isSelected ? 'accent' : undefined}
      />
    </Pressable>
  );
};
