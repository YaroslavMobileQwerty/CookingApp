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
  isOverPhoto = false,
  testID,
}: IconButtonProps) => {
  const { theme } = useUnistyles();
  const { isPressed, onPressIn, onPressOut } = usePressed();

  const variantStyles = styles.useVariants({
    size,
    isPressed: isPressed && !isDisabled,
    isDisabled,
    isOverPhoto,
  });
  const glyphSize =
    size === 'xs'
      ? theme.metrics.iconButtonXsGlyph
      : size === 'sm'
        ? theme.metrics.iconButtonSmGlyph
        : undefined;
  // The touch area stays above 44 pt: 32 + 2 × 8 and 28 + 2 × 12.
  const hitSlop = size === 'xs' ? theme.hitSlop.lg : size === 'sm' ? theme.hitSlop.md : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isDisabled, selected: isSelected }}
      disabled={isDisabled}
      hitSlop={hitSlop}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.button}
      testID={testID}
    >
      <Icon
        name={isSelected && selectedIcon ? selectedIcon : icon}
        size={glyphSize}
        intent={isSelected ? 'accent' : undefined}
      />
    </Pressable>
  );
};
