import type { ReactNode } from 'react';

export interface SortableListProps<TItem> {
  items: readonly TItem[];
  keyOf: (item: TItem) => string;
  // Headings («для соусу») have no handle: rows move around them.
  isFixed?: (item: TItem) => boolean;
  // `handle` is the drag handle to place in the row; null for a fixed item.
  renderItem: (item: TItem, handle: ReactNode) => ReactNode;
  // The handle's name for the screen reader, which moves rows with «Вище» / «Нижче» instead.
  handleLabel: (item: TItem) => string;
  moveUpLabel: string;
  moveDownLabel: string;
  onReorder: (items: TItem[]) => void;
  testID?: string;
}
