export interface IngredientRow {
  id: string;
  name: string;
  // Display-ready amount for the chosen servings.
  quantity: string;
  // A rewritten recipe: the printed row my handwriting replaced («Паста 200 г»), struck through.
  original?: string;
  // A row I replaced or added, written by hand.
  isHandwritten?: boolean;
  // My note in the margin of this row.
  note?: string;
}

export interface StruckRow {
  id: string;
  text: string;
}

export interface RecipeIngredientsProps {
  servings: number;
  canDecrease: boolean;
  canIncrease: boolean;
  rows: IngredientRow[];
  checked: readonly string[];
  onServings: (delta: number) => void;
  onToggle: (ingredientId: string, isChecked: boolean) => void;
  // «Кошик»: the ingredients not marked «є вдома» go to the shopping list.
  onAddToShopping: () => void;
  // Printed rows I struck out of the original.
  struck?: readonly StruckRow[];
  // «Рукописна нотатка під інгредієнтами»: pressable on my rewritten recipe (E8), plain otherwise.
  note?: { text: string; onPress?: () => void };
}
