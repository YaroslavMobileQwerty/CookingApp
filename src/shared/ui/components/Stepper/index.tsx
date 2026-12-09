import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { IconButton } from '~/shared/ui/components/IconButton';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { StepperProps } from './types';

// «−» value «+»: servings, burners. Limits are the caller's (canDecrease / canIncrease).
export const Stepper = ({
  value,
  caption,
  onDecrease,
  onIncrease,
  canDecrease = true,
  canIncrease = true,
  isInline = false,
  isCompact = false,
  testID,
}: StepperProps) => {
  const { t } = useTranslation();
  const variantStyles = styles.useVariants({ isCompact });
  const buttonSize = isCompact ? 'sm' : 'md';

  return (
    <View style={variantStyles.stepper} testID={testID}>
      <IconButton
        icon="minus"
        size={buttonSize}
        accessibilityLabel={t('common.a11y.decrease')}
        onPress={onDecrease}
        isDisabled={!canDecrease}
        testID={testID && `${testID}-decrease`}
      />
      <View style={variantStyles.value} accessibilityLiveRegion="polite">
        {isCompact ? (
          <StyledText variant="bodyLg" semibold>
            {value}
          </StyledText>
        ) : isInline ? (
          <StyledText variant="buttonSm" numberOfLines={1}>
            {caption ? `${value} ${caption}` : value}
          </StyledText>
        ) : (
          <>
            <StyledText variant="timerLg">{value}</StyledText>
            {caption && (
              <StyledText variant="micro" secondary>
                {caption}
              </StyledText>
            )}
          </>
        )}
      </View>
      <IconButton
        icon="plus"
        size={buttonSize}
        accessibilityLabel={t('common.a11y.increase')}
        onPress={onIncrease}
        isDisabled={!canIncrease}
        testID={testID && `${testID}-increase`}
      />
    </View>
  );
};
