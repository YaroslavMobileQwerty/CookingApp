import { View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { StepNumberProps } from './types';

export const StepNumber = ({ value, isActive = false, testID }: StepNumberProps) => {
  const variantStyles = styles.useVariants({ isActive });

  return (
    <View style={variantStyles.circle} testID={testID}>
      <StyledText variant="tag" onAccent={isActive} isLifted>
        {value}
      </StyledText>
    </View>
  );
};
