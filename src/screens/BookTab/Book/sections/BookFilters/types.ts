import type { BookSection } from '~/domain/book/types';

export interface BookFiltersProps {
  sections: readonly { value: BookSection; label: string }[];
  selected: BookSection;
  onSelect: (section: BookSection) => void;
  onSort: () => void;
}
