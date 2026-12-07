import { View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { BadgeProps } from './types';

// Decorative: the control it sits on carries the count in its own label.
export const Badge = ({ count, testID }: BadgeProps) => {
  const isDot = count === undefined;

  const variantStyles = styles.useVariants({ isDot });

  return (
    <View
      style={variantStyles.badge}
      importantForAccessibility="no-hide-descendants"
      testID={testID}
    >
      {!isDot && (
        <StyledText variant="micro" bold onAccent isCentered>
          {String(count)}
        </StyledText>
      )}
    </View>
  );
};
