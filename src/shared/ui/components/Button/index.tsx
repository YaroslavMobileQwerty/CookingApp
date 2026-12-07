import { ActivityIndicator, Pressable } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { usePressed } from '~/shared/hooks/usePressed';
import { Icon } from '~/shared/ui/icons/Icon';
import { StyledText } from '~/shared/ui/components/StyledText';
import { resolveTextColor, type TextIntent } from '~/shared/ui/styles/intent';

import styles from './styles';
import type { ButtonProps, ButtonVariant } from './types';

const LABEL_INTENT: Record<ButtonVariant, TextIntent> = {
  primary: 'onAccent',
  secondary: 'accent',
  ghost: 'accent',
  danger: 'danger',
};

export const Button = ({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  ink = 'first',
  isDisabled = false,
  isLoading = false,
  accessibilityHint,
  testID,
}: ButtonProps) => {
  const { theme } = useUnistyles();
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const isInactive = isDisabled || isLoading;

  const variantStyles = styles.useVariants({
    variant,
    size,
    ink,
    isPressed: isPressed && !isInactive,
    isDisabled,
  });

  const intent: TextIntent = isDisabled ? 'secondary' : LABEL_INTENT[variant];
  // Ghost and secondary labels follow the dish ink; a primary label is always light on the ink.
  const labelInk = variant === 'primary' || isDisabled || ink === 'first' ? undefined : ink;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isInactive, busy: isLoading }}
      disabled={isInactive}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={variantStyles.button}
      testID={testID}
    >
      {isLoading ? (
        <ActivityIndicator color={resolveTextColor(theme, intent, labelInk)} />
      ) : (
        <>
          {icon && <Icon name={icon} intent={intent} ink={labelInk} />}
          <StyledText
            variant={size === 'lg' ? 'button' : 'buttonSm'}
            onAccent={intent === 'onAccent'}
            accent={intent === 'accent'}
            danger={intent === 'danger'}
            secondary={intent === 'secondary'}
            ink={labelInk}
            numberOfLines={1}
            isLifted
          >
            {label}
          </StyledText>
        </>
      )}
    </Pressable>
  );
};
