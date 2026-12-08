import type { RevealTarget } from '~/shared/ui/components/FormScroll/types';

export interface ProductChoice {
  id: string;
  name: string;
}

export interface ProductCategory {
  // `frequent` or a shop department; the `category` of `discover_category_tapped`.
  id: string;
  title: string;
  products: ProductChoice[];
}

export interface ProductsStepProps {
  query: string;
  onQueryChange: (text: string) => void;
  // The grid while the search field is empty.
  categories: ProductCategory[];
  // What the search finds, shown instead of the grid.
  found: ProductChoice[] | null;
  selected: readonly string[];
  onToggle: (productId: string, fromSearch: boolean) => void;
  // A category tab: the section of the grid to scroll to.
  onCategory: (categoryId: string, section: RevealTarget) => void;
  // «Завжди є вдома».
  pantry: ProductChoice[];
  pantryOptions: ProductChoice[];
  isPantryOpen: boolean;
  onPantryOpen: () => void;
  onPantryClose: () => void;
  onTogglePantry: (productId: string) => void;
  // «Сфотографувати»: opens C4.
  onPhoto: () => void;
}
