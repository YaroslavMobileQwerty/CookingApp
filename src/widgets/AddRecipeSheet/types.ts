import type { Recipe } from '~/domain/recipe/types';

export interface AddRecipeSheetProps {
  isOpen: boolean;
  // «Додати страву» on F1 by default; B1 «Почати готування» names its own.
  title?: string;
  recipes: Recipe[];
  inSession: ReadonlySet<string>;
  onPick: (recipe: Recipe) => void;
  onDismiss: () => void;
  // Every change of the search field, for a search beyond the book.
  onQueryChange?: (query: string) => void;
  // F1: what the search found among all recipes (C1 «Усі»), under the book's matches.
  everywhere?: AddRecipeEverywhere;
}

export interface AddRecipeEverywhere {
  hits: readonly { id: string; title: string }[];
  // `idle`: nothing typed yet, or too little.
  state: 'idle' | 'loading' | 'offline' | 'failed' | 'ready';
  // The recipe being loaded after a tap: its row says so and taps wait.
  pendingId: string | null;
  onPick: (recipeId: string) => void;
}
