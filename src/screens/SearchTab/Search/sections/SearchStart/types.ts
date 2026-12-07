import type { QuickCategory } from '~/domain/search/filters';

export interface SearchStartProps {
  recents: readonly string[];
  onRecent: (position: number) => void;
  onRemoveRecent: (position: number) => void;
  onClearRecents: () => void;
  onCategory: (category: QuickCategory) => void;
  onDiscover: () => void;
}
