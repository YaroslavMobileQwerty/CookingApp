import type { NegativeChip } from '~/domain/discover/moods';
import type { ActiveFilter, SearchFilters } from '~/domain/search/filters';
import type { SearchScope } from '~/shared/api/search';

// The words of the chips, from the screen's `useFilterLabel`.
export interface FilterLabels {
  label: (filter: ActiveFilter) => string;
  withoutLabel: (chip: NegativeChip) => string;
  productName: (id: string) => string;
}

export interface FiltersSheetProps {
  isOpen: boolean;
  // The filters in force; the sheet edits a copy until «Показати».
  applied: SearchFilters;
  // The «без…» chips from A3: on from the start, kept by «Скинути».
  fromTastes: readonly NegativeChip[];
  scope: SearchScope;
  query: string;
  // «Моя книга» counts on the device.
  countOnDevice: (filters: SearchFilters) => number;
  labels: FilterLabels;
  onApply: (filters: SearchFilters) => void;
  onDismiss: () => void;
}
