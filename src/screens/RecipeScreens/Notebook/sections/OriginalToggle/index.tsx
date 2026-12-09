import { Pressable } from 'react-native';

import { usePressed } from '~/shared/hooks/usePressed';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';

import styles, { EYE_ICON_SIZE } from './styles';
import type { OriginalToggleProps } from './types';

// E8 · «Показати оригінал» in the header: a pill with an eye, filled while the original shows.
export const OriginalToggle = ({
  label,
  accessibilityLabel,
  isOn,
  onPress,
  testID,
}: OriginalToggleProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const variantStyles = styles.useVariants({ isOn, isPressed });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: isOn }}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.pill}
      testID={testID}
    >
      <Icon name="eye" size={EYE_ICON_SIZE} intent={isOn ? 'onAccent' : 'primary'} />
      <StyledText variant="buttonSm" onAccent={isOn} numberOfLines={1}>
        {label}
      </StyledText>
    </Pressable>
  );
};
