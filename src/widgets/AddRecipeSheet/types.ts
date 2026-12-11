import type { Recipe } from '~/domain/recipe/types';
import type { SearchHit } from '~/shared/api/search';
import type { EverywhereState } from '~/shared/hooks/useEverywhereSearch';
import type { RecipeCardItem } from '~/shared/hooks/useRecipeCardItems';

export interface AddRecipeSheetProps {
  isOpen: boolean;
  // «Додати страву» on F1 by default; B1 «Обрати рецепт» names its own.
  title?: string;
  // The book, on the device.
  recipes: Recipe[];
  inSession: ReadonlySet<string>;
  // A book row; `position` counts from 0 within the book's rows.
  onPick: (recipe: Recipe, position: number) => void;
  onDismiss: () => void;
  // Every change of the search field, for a search beyond the book.
  onQueryChange?: (query: string) => void;
  // What the search found among all recipes (C1 «Усі»), under the book's matches.
  everywhere?: AddRecipeEverywhere;
  // B1: the filter button with its count by the field and the chips under it (C1, C2).
  filters?: AddRecipeFilters;
  // B1: the book's matches for the words and the filters; by default by title and ingredients.
  filterBook?: (recipes: Recipe[], query: string) => Recipe[];
  // B1: what the sheet shows under the book while nothing is typed and no filter is on.
  sections?: AddRecipeSection[];
  // B1: over the book's rows while nothing is typed: «З моєї книги».
  bookTitle?: string;
  // B1, an empty book: a note where the book's rows would be.
  emptyBookHint?: string;
}

export interface AddRecipeEverywhere {
  hits: readonly SearchHit[];
  state: EverywhereState;
  // The recipe being loaded after a tap: its row says so and taps wait.
  pendingId: string | null;
  onPick: (hit: SearchHit, position: number) => void;
}

export interface AddRecipeFilterChip {
  key: string;
  label: string;
}

export interface AddRecipeFilters {
  chips: readonly AddRecipeFilterChip[];
  onOpen: () => void;
  onRemove: (key: string) => void;
}

export interface AddRecipeSection {
  key: string;
  // «На обід», «Почни з цих».
  title: string;
  hint?: string;
  items: readonly RecipeCardItem[];
  onPick: (item: RecipeCardItem, position: number) => void;
}
