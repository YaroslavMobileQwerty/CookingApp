import type { ProcessGroup } from '~/domain/cooking/process';
import type { Meal } from '~/domain/discover/today';

// One recipe for the time of day, already worded by the screen.
export interface TodayItem {
  id: string;
  title: string;
  meta: string;
  parallel?: string;
  process: ProcessGroup;
  coverPhoto?: string;
  coverBlurhash?: string;
  // Absent on my own recipes.
  isSaved?: boolean;
}

export interface SearchStartProps {
  recents: readonly string[];
  onRecent: (position: number) => void;
  onRemoveRecent: (position: number) => void;
  onClearRecents: () => void;
  onDiscover: () => void;
  // «На сніданок / На обід / На вечерю»: recipes for the time of day; the block is not shown while
  // there are none (loading, offline with nothing on the device, a server failure).
  meal: Meal;
  todayItems: readonly TodayItem[];
  onTodayOpen: (item: TodayItem, position: number) => void;
  onTodayBookmark: (item: TodayItem) => void;
}
