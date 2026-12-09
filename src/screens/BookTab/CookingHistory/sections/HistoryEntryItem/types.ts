import type { ProcessGroup } from '~/domain/cooking/process';

export interface HistoryEntryView {
  id: string;
  title: string;
  // «учора, 19:40», «неділя, 09:15», «28 листопада, 10:30».
  when: string;
  // F7 · stars, when the cook gave them.
  rating?: number;
  // The photo of this cooking, else the recipe's cover; the process stands in without either.
  thumb?: string;
  process: ProcessGroup;
  // Only the photo of this cooking is shown large in the open entry.
  cookedPhoto?: string;
  // «Готувалось 40 хв», «3 порції».
  elapsed: string;
  servings: string;
  notes: readonly { key: string; text: string }[];
}

export interface HistoryEntryItemProps {
  entry: HistoryEntryView;
  isOpen: boolean;
  onToggle: () => void;
  onOpenRecipe: () => void;
  onCookAgain: () => void;
}
