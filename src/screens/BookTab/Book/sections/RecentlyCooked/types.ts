import type { ProcessGroup } from '~/domain/cooking/process';

export interface RecentDish {
  // The history entry: one recipe appears once, with its latest cooking.
  id: string;
  recipeId: string;
  title: string;
  // «учора», «неділя», «2 грудня».
  when: string;
  // The photo of that cooking, else the recipe's cover; the process stands in without either.
  photo?: string;
  process: ProcessGroup;
}

export interface RecentlyCookedProps {
  dishes: readonly RecentDish[];
  onOpen: (dish: RecentDish, position: number) => void;
  onOpenHistory: () => void;
}
