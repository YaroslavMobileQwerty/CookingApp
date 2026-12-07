export interface ReviewProduct {
  id: string;
  name: string;
}

export interface ReviewListProps {
  products: ReviewProduct[];
  onRemove: (productId: string) => void;
  // «Додати пропущене»: the text in the field and what the catalogue has for it.
  query: string;
  onQueryChange: (text: string) => void;
  suggestions: ReviewProduct[];
  onAdd: (productId: string) => void;
}
