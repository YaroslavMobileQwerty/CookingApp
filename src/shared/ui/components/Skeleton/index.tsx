import { View } from 'react-native';

import styles from './styles';
import type { SkeletonProps } from './types';

// A still placeholder in the shape of the content. The screen that shows it reads «loading».
export const Skeleton = ({ width, height, isRound = false, testID }: SkeletonProps) => {
  const variantStyles = styles.useVariants({ isRound });

  return (
    <View
      style={variantStyles.block(width, height)}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      testID={testID}
    />
  );
};
