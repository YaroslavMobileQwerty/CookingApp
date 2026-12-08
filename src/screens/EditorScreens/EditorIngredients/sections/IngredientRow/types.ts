import type { ReactNode } from 'react';

import type { Ingredient } from '~/domain/recipe/types';
import type { ProductSuggestion } from '~/widgets/ProductSuggestions/types';

export interface IngredientRowProps {
  ingredient: Ingredient;
  unitLabel: string;
  // The drag handle from `SortableList`.
  handle: ReactNode;
  isFocused: boolean;
  // Catalogue products for what is typed in the name; empty when the row is not being typed in.
  suggestions: readonly ProductSuggestion[];
  onChangeName: (name: string) => void;
  onPickSuggestion: (suggestion: ProductSuggestion) => void;
  // `null` for an empty field; a half-typed «1/» is not reported.
  onChangeAmount: (amount: number | null) => void;
  onUnitPress: () => void;
  // The same as a swipe: the row goes, with «Скасувати» in a toast.
  onDelete: () => void;
}
