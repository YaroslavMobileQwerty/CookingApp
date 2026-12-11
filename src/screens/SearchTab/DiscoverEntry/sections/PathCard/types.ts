import type { ReactNode } from 'react';

import type { DishInk } from '~/shared/ui/styles/intent';

// The three inks of the entry: blue, purple, walnut.
export type PathInk = Exclude<DishInk, 'none'>;

export interface PathCardProps {
  title: string;
  text: string;
  // The path's own dish ink: the line, the tint, the shadow, the title and «Почати» (decision
  // 11.12.2026).
  ink: PathInk;
  art: ReactNode;
  onPress: () => void;
  testID: string;
}
