import type { ReactNode } from 'react';

export interface SwipeToDeleteProps {
  children: ReactNode;
  // A swipe to the left past the threshold, or the screen reader's «Видалити» action.
  onDelete: () => void;
  // «Видалити», the action's name for the screen reader.
  deleteLabel: string;
  // No paper behind the row: it stands on the page's own background.
  isTransparent?: boolean;
  testID?: string;
}
