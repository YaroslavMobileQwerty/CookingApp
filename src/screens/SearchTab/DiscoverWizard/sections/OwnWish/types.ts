export interface WishSuggestion {
  // The chip the tag becomes in «Хочеться».
  key: string;
  label: string;
}

export interface OwnWishProps {
  query: string;
  onQueryChange: (text: string) => void;
  // The tags that match what is typed; null while the field is empty.
  suggestions: WishSuggestion[] | null;
  onAdd: (key: string) => void;
}
