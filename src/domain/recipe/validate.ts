import type { Recipe } from './types';

// Graph rules a parsed recipe must also meet before it can be cooked (plan 1.1).
export type RecipeIssue =
  | { kind: 'duplicateId'; id: string }
  | { kind: 'unknownTrack'; stepId: string; trackId: string }
  | { kind: 'unknownDependency'; stepId: string; dependsOn: string }
  | { kind: 'unknownIngredient'; stepId: string; ingredientId: string }
  | { kind: 'cycle'; stepIds: string[] }
  | { kind: 'timerWithoutLabel'; stepId: string };

const findDuplicates = (ids: string[]): string[] => {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  ids.forEach(id => (seen.has(id) ? duplicates.add(id) : seen.add(id)));
  return [...duplicates];
};

// Steps that sit on a cycle of `dependsOn`, found with Kahn's algorithm: whatever cannot be
// ordered is on a cycle or waits for one.
const stepsOnCycles = (recipe: Recipe): string[] => {
  const known = new Set(recipe.steps.map(step => step.id));
  const waiting = new Map(
    recipe.steps.map(step => [step.id, step.dependsOn.filter(dep => known.has(dep)).length]),
  );
  const ready = recipe.steps.filter(step => waiting.get(step.id) === 0).map(step => step.id);
  const ordered = new Set<string>();
  while (ready.length > 0) {
    const current = ready.shift() as string;
    ordered.add(current);
    recipe.steps
      .filter(step => step.dependsOn.includes(current))
      .forEach(step => {
        const left = (waiting.get(step.id) ?? 0) - 1;
        waiting.set(step.id, left);
        if (left === 0) ready.push(step.id);
      });
  }
  return recipe.steps.map(step => step.id).filter(stepId => !ordered.has(stepId));
};

export const validateRecipe = (recipe: Recipe): RecipeIssue[] => {
  const issues: RecipeIssue[] = [];
  const allIds = [
    ...recipe.steps.map(step => step.id),
    ...recipe.tracks.map(track => track.id),
    ...recipe.ingredients.map(ingredient => ingredient.id),
  ];
  findDuplicates(allIds).forEach(duplicate => issues.push({ kind: 'duplicateId', id: duplicate }));

  const trackIds = new Set(recipe.tracks.map(track => track.id));
  const stepIds = new Set(recipe.steps.map(step => step.id));
  const ingredientIds = new Set(recipe.ingredients.map(ingredient => ingredient.id));

  recipe.steps.forEach(step => {
    if (!trackIds.has(step.trackId)) {
      issues.push({ kind: 'unknownTrack', stepId: step.id, trackId: step.trackId });
    }
    step.dependsOn
      .filter(dep => !stepIds.has(dep))
      .forEach(dep => issues.push({ kind: 'unknownDependency', stepId: step.id, dependsOn: dep }));
    step.ingredientIds
      .filter(ingredientId => !ingredientIds.has(ingredientId))
      .forEach(ingredientId =>
        issues.push({ kind: 'unknownIngredient', stepId: step.id, ingredientId }),
      );
    if (step.durationSec !== undefined && !step.timerLabel) {
      issues.push({ kind: 'timerWithoutLabel', stepId: step.id });
    }
  });

  const cyclic = stepsOnCycles(recipe);
  if (cyclic.length > 0) issues.push({ kind: 'cycle', stepIds: cyclic });

  return issues;
};

export const isCookable = (recipe: Recipe): boolean => validateRecipe(recipe).length === 0;
