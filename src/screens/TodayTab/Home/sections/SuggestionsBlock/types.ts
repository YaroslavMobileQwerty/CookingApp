import type { Meal } from '~/domain/discover/today';
import type { RecipeCardItem } from '~/shared/hooks/useRecipeCardItems';

export interface SuggestionCard extends RecipeCardItem {
  // Undefined for my own recipe: it has no bookmark.
  isSaved?: boolean;
}

// `hidden` is both «nothing to show» and «the server failed»: the section is not drawn.
export type SuggestionsState = 'loading' | 'cards' | 'hidden';

export interface SuggestionsBlockProps {
  state: SuggestionsState;
  // Names the section: «На сніданок / На обід / На вечерю».
  meal: Meal;
  cards: readonly SuggestionCard[];
  onOpen: (card: SuggestionCard, position: number) => void;
  onBookmark: (card: SuggestionCard) => void;
}
