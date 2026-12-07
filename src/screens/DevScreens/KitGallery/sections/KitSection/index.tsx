import type { ReactNode } from 'react';
import { View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';

interface KitSectionProps {
  // A component or group name: a code identifier, not copy.
  name: string;
  children: ReactNode;
}

export const KitSection = ({ name, children }: KitSectionProps) => (
  <View style={styles.section}>
    <StyledText variant="overline" secondary accessibilityRole="header">
      {name}
    </StyledText>
    {children}
  </View>
);
