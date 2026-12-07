import type { ParallelizeResult } from '~/domain/ai/parallelize';
import type { Recipe } from '~/domain/recipe/types';

import type { Doubt } from './record';

// Stage 3: the linear recipe laid out on tracks by the server AI module from plan 2.3
// (`runParallelize` with a provider from `createProvider`). The model may only arrange: what it
// returns is checked against the linear recipe, and the parts it must not touch are put back.

export type Parallelizer = (
  recipe: Recipe,
  options?: { servingsUnknown?: boolean },
) => Promise<ParallelizeResult>;

export interface DecomposeResult {
  recipe: Recipe;
  uncertain: ParallelizeResult['uncertain'];
  doubts: Doubt[];
}

const sameIngredient = (a: Recipe['ingredients'][number], b: Recipe['ingredients'][number]) =>
  a.name === b.name && a.amount === b.amount && a.unit === b.unit;

// `servingsUnknown`: the source gave no servings (a `servingsMissing` doubt from normalize). The
// model estimates them from the amounts (decided 06.12.2026, Т50); the estimate is a doubt too,
// so the recipe goes to a person.
export const decompose = async (
  linear: Recipe,
  parallelize: Parallelizer,
  { servingsUnknown = false }: { servingsUnknown?: boolean } = {},
): Promise<DecomposeResult> => {
  const result = await parallelize(linear, servingsUnknown ? { servingsUnknown } : undefined);
  const doubts: Doubt[] = [];
  const servings = servingsUnknown ? result.recipe.servings : linear.servings;
  if (servingsUnknown) {
    doubts.push({ stage: 'decompose', kind: 'servingsEstimated', detail: String(servings) });
  }

  // Ingredients come from the source; the model returning others is a doubt, and ours stay.
  const byId = new Map(result.recipe.ingredients.map(item => [item.id, item]));
  linear.ingredients.forEach(item => {
    const answered = byId.get(item.id);
    if (!answered || !sameIngredient(item, answered)) {
      doubts.push({ stage: 'decompose', kind: 'ingredientChanged', targetId: item.id });
    }
  });
  const knownIngredients = new Set(linear.ingredients.map(item => item.id));

  // Photos and the step text belong to the source; a step the model dropped or merged is a doubt.
  const linearSteps = new Map(linear.steps.map(step => [step.id, step]));
  const answeredIds = new Set(result.recipe.steps.map(step => step.id));
  linear.steps
    .filter(step => !answeredIds.has(step.id))
    .forEach(step => doubts.push({ stage: 'decompose', kind: 'stepMissing', targetId: step.id }));

  const steps = result.recipe.steps.map(step => {
    const original = linearSteps.get(step.id);
    const photo = original?.photo;
    return {
      ...step,
      ingredientIds: step.ingredientIds.filter(id => knownIngredients.has(id)),
      ...(photo ? { photo } : {}),
    };
  });

  return {
    recipe: {
      ...result.recipe,
      id: linear.id,
      authorId: linear.authorId,
      title: linear.title,
      ...(linear.coverPhoto ? { coverPhoto: linear.coverPhoto } : {}),
      servings,
      locale: linear.locale,
      source: linear.source,
      visibility: linear.visibility,
      ingredients: linear.ingredients,
      steps,
    },
    uncertain: result.uncertain,
    doubts,
  };
};
