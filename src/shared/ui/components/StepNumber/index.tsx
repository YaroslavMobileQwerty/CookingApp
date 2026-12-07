import { View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { StepNumberProps } from './types';

export const StepNumber = ({ value, testID }: StepNumberProps) => (
  <View style={styles.circle} testID={testID}>
    <StyledText variant="tag" isLifted>
      {value}
    </StyledText>
  </View>
);
