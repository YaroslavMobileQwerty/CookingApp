import type { ReactNode } from 'react';

export interface SwipeToDeleteProps {
  children: ReactNode;
  // A swipe to the left past the threshold, or the screen reader's «Видалити» action.
  onDelete: () => void;
  // «Видалити», the action's name for the screen reader.
  deleteLabel: string;
  testID?: string;
}
