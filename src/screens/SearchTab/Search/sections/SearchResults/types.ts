import type { ProcessGroup } from '~/domain/cooking/process';
import type { ActiveFilter } from '~/domain/search/filters';
import type { SearchScope } from '~/shared/api/search';

export type { SearchScope } from '~/shared/api/search';

// One card, already worded by the screen.
export interface ResultItem {
  id: string;
  title: string;
  meta: string;
  parallel?: string;
  process: ProcessGroup;
  coverPhoto?: string;
  // Someone else's recipe: «Анна К.», opens their profile.
  authorLabel?: string;
  // Absent on my own recipes.
  isSaved?: boolean;
}

export interface ResultChip {
  filter: ActiveFilter;
  label: string;
}

export type ResultsState = 'loading' | 'error' | 'empty' | 'list';

export interface SearchResultsProps {
  scope: SearchScope;
  onScope: (scope: SearchScope) => void;
  activeCount: number;
  onOpenFilters: () => void;
  chips: readonly ResultChip[];
  onRemoveChip: (chip: ResultChip) => void;
  state: ResultsState;
  items: readonly ResultItem[];
  onOpen: (item: ResultItem, position: number) => void;
  onAuthor: (item: ResultItem) => void;
  onBookmark: (item: ResultItem) => void;
  // The end of the list: the next page of twenty.
  onEndReached: () => void;
  isLoadingMore: boolean;
  onRetry: () => void;
  isRetrying: boolean;
  // Empty result: only when filters are on.
  canReset: boolean;
  onReset: () => void;
  onGenerate: () => void;
}
