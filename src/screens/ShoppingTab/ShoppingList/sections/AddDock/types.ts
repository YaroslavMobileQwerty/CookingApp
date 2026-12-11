import type { ReactNode } from 'react';

export type AddMode = 'product' | 'recipe';

export interface AddDockProps {
  // Closed: a flat round «+» over the tab bar. Open: the dock in its place.
  isOpen: boolean;
  mode: AddMode;
  query: string;
  // Over the results, on the right: «4 продукти».
  caption?: string;
  // The cooking mini panel is over the tab bar: the button and the dock stand above it.
  isRaised: boolean;
  onOpen: () => void;
  // A tap outside the dock.
  onClose: () => void;
  onModeChange: (mode: AddMode) => void;
  onQuery: (query: string) => void;
  // «Готово» on the keyboard. The button next to the field only clears the text (`onQuery('')`).
  onSubmit: () => void;
  // What was found, between the switch and the field.
  children?: ReactNode;
  testID?: string;
}
