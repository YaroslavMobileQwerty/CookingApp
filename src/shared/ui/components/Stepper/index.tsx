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
  testID,
}: StepperProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.stepper} testID={testID}>
      <IconButton
        icon="minus"
        accessibilityLabel={t('common.a11y.decrease')}
        onPress={onDecrease}
        isDisabled={!canDecrease}
        testID={testID && `${testID}-decrease`}
      />
      <View style={styles.value} accessibilityLiveRegion="polite">
        <StyledText variant="timerLg">{value}</StyledText>
        {caption && (
          <StyledText variant="micro" secondary>
            {caption}
          </StyledText>
        )}
      </View>
      <IconButton
        icon="plus"
        accessibilityLabel={t('common.a11y.increase')}
        onPress={onIncrease}
        isDisabled={!canIncrease}
        testID={testID && `${testID}-increase`}
      />
    </View>
  );
};
