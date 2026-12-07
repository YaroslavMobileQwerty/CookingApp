import type { ReactNode } from 'react';

export interface RowAction {
  label: string;
  onPress: () => void;
  testID: string;
}

export interface NotebookRowProps {
  // The printed text of the original; absent for a row I added.
  printed?: string;
  // The amount or the timer next to the printed text.
  printedMeta?: string;
  // What I wrote instead, or the row I added.
  handwritten?: string;
  note?: string;
  isStruck: boolean;
  // Above the row once it is tapped: «Замінити», «Закреслити», «Нотатка» or «Змінити», «Повернути
  // як було».
  actions?: RowAction[];
  // The handwritten field while the row is being written.
  editor?: ReactNode;
  onPress: () => void;
  onNotePress?: () => void;
  isHeading?: boolean;
  testID: string;
}
