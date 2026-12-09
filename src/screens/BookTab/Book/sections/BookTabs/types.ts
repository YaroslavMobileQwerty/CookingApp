import type { BookSection } from '~/domain/book/types';

export interface BookTabsProps {
  sections: readonly { value: BookSection; label: string }[];
  selected: BookSection;
  onSelect: (section: BookSection) => void;
  // «+ Колекція», last in the row.
  onCreateCollection: () => void;
}
