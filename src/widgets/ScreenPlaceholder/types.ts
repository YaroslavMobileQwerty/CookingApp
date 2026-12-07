import type { ReactNode } from 'react';

export interface ScreenPlaceholderProps {
  // The screen code from docs/03-screens.md: `D1`, `F2`.
  code: string;
  // Pinned above the code, such as the offline banner (J2).
  top?: ReactNode;
  // Development-only extras, such as the way into the kit gallery on B1.
  children?: ReactNode;
}
