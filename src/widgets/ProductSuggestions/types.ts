export interface ProductSuggestion {
  id: string;
  // The product's name in the language the suggestion is for.
  name: string;
}

export interface ProductSuggestionsProps {
  suggestions: readonly ProductSuggestion[];
  onPick: (suggestion: ProductSuggestion) => void;
  // What is typed in the field: a name that starts with it shows that part in bold («Шпинат»).
  query?: string;
  testID?: string;
}
