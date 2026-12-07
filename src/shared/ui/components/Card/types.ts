import type { ReactNode } from 'react';

interface CardBase {
  children: ReactNode;
  testID?: string;
}

export type CardProps =
  | (CardBase & { onPress?: undefined; accessibilityLabel?: undefined })
  // A pressable card needs a name for screen readers.
  | (CardBase & { onPress: () => void; accessibilityLabel: string });
