import type { RecipeCardItem } from '~/shared/hooks/useRecipeCardItems';

export interface SuggestionCard extends RecipeCardItem {
  // Undefined for my own recipe: it has no bookmark.
  isSaved?: boolean;
}

// `hidden` is both «nothing to show» and «the server failed»: only «Не знаю, що хочу» stays.
export type SuggestionsState = 'loading' | 'cards' | 'hidden';

export interface SuggestionsBlockProps {
  state: SuggestionsState;
  cards: readonly SuggestionCard[];
  onOpen: (card: SuggestionCard, position: number) => void;
  onBookmark: (card: SuggestionCard) => void;
  onDiscover: () => void;
}
