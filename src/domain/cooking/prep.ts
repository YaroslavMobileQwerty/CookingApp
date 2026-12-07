import type { Recipe, Step, TrackKind } from '~/domain/recipe/types';

// F1 · Підготовка: what can be done before the stove and what the checklist holds.

// Tracks without heat: a board or a bowl.
const COLD_TRACKS: readonly TrackKind[] = ['board', 'bowl'];

// F1 · «Підготовчий крок (без плити)»: nothing before it, no timer, no heat, on a board or in a
// bowl (нарізати, розморозити). The docs name examples, not a rule (unconfirmed).
export const isPrepStep = (step: Step, recipe: Recipe): boolean => {
  const track = recipe.tracks.find(item => item.id === step.trackId);
  return (
    step.dependsOn.length === 0 &&
    !step.durationSec &&
    step.heat === undefined &&
    track !== undefined &&
    COLD_TRACKS.includes(track.kind)
  );
};

export const prepSteps = (recipe: Recipe): Step[] =>
  recipe.steps.filter(step => isPrepStep(step, recipe));

export type ChecklistKind = 'ingredient' | 'cookware';

export interface ChecklistItem {
  // Unique across the session: the same product in two dishes stays two rows.
  key: string;
  kind: ChecklistKind;
  id: string;
}

// F1 · «Чеклист згруповано за стравами»: the dish's ingredients, then its cookware.
export const checklistItems = (recipe: Recipe): ChecklistItem[] => [
  ...recipe.ingredients.map(item => ({
    key: `${recipe.id}:ingredient:${item.id}`,
    kind: 'ingredient' as const,
    id: item.id,
  })),
  ...recipe.tracks.map(track => ({
    key: `${recipe.id}:cookware:${track.id}`,
    kind: 'cookware' as const,
    id: track.id,
  })),
];
