export interface StepRow {
  id: string;
  title: string;
  text: string;
  // «таймер 4 хв» for a step with a timer.
  timerTag?: string;
  // A rewritten recipe: the printed text my handwriting replaced, struck through.
  original?: string;
  // A step I replaced or added, written by hand.
  isHandwritten?: boolean;
  note?: string;
}

export interface RecipeStepsProps {
  steps: StepRow[];
  // The one row showing its full text, if any.
  expandedIndex: number | null;
  onToggle: (index: number) => void;
  // Printed steps I struck out of the original.
  struck?: readonly { id: string; title: string }[];
  // «Показати оригінал» / «Показати мої правки» on a rewritten recipe.
  originalToggle?: { label: string; onPress: () => void };
}
