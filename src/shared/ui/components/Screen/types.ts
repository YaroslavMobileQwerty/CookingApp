import type { ReactNode } from 'react';

export interface ScreenProps {
  children: ReactNode;
  // Ruled paper: only the recipe page, the notebook, and the cooking step have it.
  lined?: boolean;
  // Pads the content below the status bar / above the home indicator.
  hasTopInset?: boolean;
  hasBottomInset?: boolean;
  testID?: string;
}
