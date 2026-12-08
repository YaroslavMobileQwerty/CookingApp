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
  // The «без…» chips from A3: on from the start, back on after «Скинути».
  fromTastes: readonly NegativeChip[];
  // Where the search looks, in force; edited with the filters.
  scope: SearchScope;
  query: string;
  // «Моя книга» counts on the device.
  countOnDevice: (filters: SearchFilters) => number;
  labels: FilterLabels;
  onApply: (filters: SearchFilters, scope: SearchScope) => void;
  // «Скинути»: the search starts over, as the screen was when opened; the sheet closes.
  onReset: () => void;
  onDismiss: () => void;
}
