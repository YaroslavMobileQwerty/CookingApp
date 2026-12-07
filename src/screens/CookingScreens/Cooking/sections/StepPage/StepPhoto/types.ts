import type { ReactNode } from 'react';

export interface StepPhotoProps {
  uri: string;
  // The small process icon in the corner: the one that flies into the timers block.
  badge: ReactNode;
  accessibilityLabel: string;
  // The photo is not on the device after all: the page shows the big icon instead.
  onError: () => void;
  testID?: string;
}
