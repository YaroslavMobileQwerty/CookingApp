import type { ComponentRef, ReactNode, RefObject } from 'react';
import type { View } from 'react-native';

export interface NotebookRowProps {
  // The printed text of the original; absent for a row I added.
  printed?: string;
  // The amount or the timer next to the printed text.
  printedMeta?: string;
  // What I wrote instead, or the row I added.
  handwritten?: string;
  note?: string;
  isStruck: boolean;
  // The row's menu is open: the line is tinted and holds `anchorRef`.
  isSelected: boolean;
  // The note's menu is open: the note is tinted and holds `anchorRef`.
  isNoteSelected: boolean;
  // Where the open menu measures its line.
  anchorRef: RefObject<ComponentRef<typeof View> | null>;
  // The handwritten field while the row is being written.
  editor?: ReactNode;
  onPress: () => void;
  onNotePress?: () => void;
  isHeading?: boolean;
  testID: string;
}
