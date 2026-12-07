export type SuggestionKind = 'recipe' | 'product';

export interface Suggestion {
  text: string;
  kind: SuggestionKind;
}

export interface SearchSuggestionsProps {
  suggestions: readonly Suggestion[];
  // `position` is the row's place in the list, from 0.
  onPick: (suggestion: Suggestion, position: number) => void;
}
