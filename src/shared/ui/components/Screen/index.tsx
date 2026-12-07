import { View } from 'react-native';

import { PaperBackground } from './PaperBackground';
import styles from './styles';
import type { ScreenProps } from './types';

export const Screen = ({
  children,
  lined = false,
  hasTopInset = true,
  hasBottomInset = false,
  testID,
}: ScreenProps) => {
  const variantStyles = styles.useVariants({ hasTopInset, hasBottomInset });

  return (
    <View style={variantStyles.screen} testID={testID}>
      {lined && <PaperBackground />}
      {children}
    </View>
  );
};
