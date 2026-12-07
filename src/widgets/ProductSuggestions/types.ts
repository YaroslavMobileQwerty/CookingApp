export interface ProductSuggestion {
  id: string;
  // The product's name in the language the suggestion is for.
  name: string;
}

export interface ProductSuggestionsProps {
  suggestions: readonly ProductSuggestion[];
  onPick: (suggestion: ProductSuggestion) => void;
  testID?: string;
}
