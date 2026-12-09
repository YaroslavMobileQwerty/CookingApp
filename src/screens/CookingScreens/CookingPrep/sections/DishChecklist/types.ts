import type { ChecklistKind } from '~/domain/cooking/prep';
import type { DishInk } from '~/shared/ui/styles/intent';

export interface ChecklistRow {
  key: string;
  kind: ChecklistKind;
  name: string;
  // Display-ready amount; empty for cookware.
  quantity: string;
}

export interface DishChecklistProps {
  recipeId: string;
  title: string;
  ink: DishInk;
  servings: number;
  canDecrease: boolean;
  canIncrease: boolean;
  rows: ChecklistRow[];
  checked: ReadonlySet<string>;
  onServings: (delta: number) => void;
  onToggle: (row: ChecklistRow, isChecked: boolean) => void;
}
