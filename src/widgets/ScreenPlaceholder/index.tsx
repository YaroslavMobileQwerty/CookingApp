import { View } from 'react-native';

import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { ScreenPlaceholderProps } from './types';

// Stands in for a screen until it is built (plan 0.5): shows only the screen code, so every
// route can be walked and recognised.
export const ScreenPlaceholder = ({ code, top, children }: ScreenPlaceholderProps) => (
  <Screen testID={`screen-${code}`}>
    {top}
    <View style={styles.content}>
      <StyledText variant="display" accent isCentered>
        {code}
      </StyledText>
      {children}
    </View>
  </Screen>
);
