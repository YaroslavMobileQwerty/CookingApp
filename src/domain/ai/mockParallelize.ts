import type { Ingredient, Recipe, RecipeLocale, Step } from '~/domain/recipe/types';

import type { ParallelizeRequest, ParallelizeResult, UncertainMark } from './parallelize';

// A stand-in for the model while no provider is chosen (docs/05-open-questions.md, question 36):
// it keeps the server and the editor working end to end, but does not lay anything out in
// parallel. Text becomes one track of steps in a chain, one step per line, with a timer where a
// line names minutes. Every guess is marked uncertain, as a real answer would be.

// The one track a text recipe lands on. This is mock data and never ships to users.
const MOCK_TRACK_LABEL: Record<RecipeLocale, string> = {
  uk: 'Основне',
  en: 'Main',
  de: 'Haupt',
  pt: 'Principal',
};

const MINUTES = /(\d{1,3})\s*(?:хв|хвилин\w*|min\w*|Min\w*)/i;
const LIST_MARKER = /^\s*(?:\d+[.)]|[-•*])\s*/;
const TITLE_LENGTH = 40;

const shorten = (text: string): string =>
  text.length <= TITLE_LENGTH ? text : `${text.slice(0, TITLE_LENGTH - 1).trimEnd()}…`;

const stepFromLine = (line: string, index: number, previous: string | undefined): Step => {
  const minutes = MINUTES.exec(line)?.[1];
  const title = shorten(line);
  return {
    id: `s${index + 1}`,
    trackId: 't1',
    title,
    text: line,
    process: 'other',
    attention: minutes ? 'passive' : 'active',
    ...(minutes ? { durationSec: Number(minutes) * 60, timerLabel: title } : {}),
    dependsOn: previous ? [previous] : [],
    ingredientIds: [],
  };
};

// Grams or millilitres in one serving, for the mock's estimate of servings from the amounts.
const SERVING_GRAMS = 300;
const GRAMS: Partial<Record<Ingredient['unit'], number>> = { g: 1, kg: 1000, ml: 1, l: 1000 };
const MAX_SERVINGS = 12;

// The mock's stand-in for the model's estimate: the weighed amounts over a usual portion. Without
// weighed amounts the recipe's own number stays.
export const estimateServings = (recipe: Recipe): number => {
  const grams = recipe.ingredients.reduce((sum, item) => {
    const factor = GRAMS[item.unit];
    return factor && item.amount ? sum + item.amount * factor : sum;
  }, 0);
  if (grams === 0) return recipe.servings;
  return Math.min(MAX_SERVINGS, Math.max(1, Math.round(grams / SERVING_GRAMS)));
};

const marksFor = (steps: Step[]): UncertainMark[] =>
  steps.flatMap(step => [
    { stepId: step.id, field: 'track' as const },
    ...(step.durationSec === undefined ? [] : [{ stepId: step.id, field: 'duration' as const }]),
  ]);

export const mockParallelize = (
  request: ParallelizeRequest,
  ids: { recipeId: string; authorId: string },
): ParallelizeResult => {
  if (request.kind === 'recipe') {
    const recipe = {
      ...request.recipe,
      id: ids.recipeId,
      authorId: ids.authorId,
      ...(request.servingsUnknown ? { servings: estimateServings(request.recipe) } : {}),
    };
    return { recipe, uncertain: marksFor(recipe.steps) };
  }

  const lines = request.text
    .split('\n')
    .map(line => line.replace(LIST_MARKER, '').trim())
    .filter(line => line.length > 0);
  const [firstLine = request.text.trim()] = lines;
  const title = request.title ?? shorten(firstLine);
  const body = request.title ? lines : lines.slice(1);
  const stepLines = body.length > 0 ? body : lines;
  const steps = stepLines.map((line, index) =>
    stepFromLine(line, index, index > 0 ? `s${index}` : undefined),
  );

  const recipe: Recipe = {
    id: ids.recipeId,
    authorId: ids.authorId,
    title,
    description: '',
    servings: 2,
    tags: [],
    visibility: 'private',
    locale: request.locale,
    source: { type: 'manual' },
    ingredients: [],
    tracks: [{ id: 't1', kind: 'other', label: MOCK_TRACK_LABEL[request.locale] }],
    steps,
  };
  return { recipe, uncertain: marksFor(steps) };
};
