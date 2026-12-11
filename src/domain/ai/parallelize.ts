import { z } from 'zod';

import { recipeSchema } from '~/domain/recipe/schema';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';
import { type RecipeIssue, validateRecipe } from '~/domain/recipe/validate';

// The contract of the server parallelizer (docs/02-architecture.md, «AI-функції на сервері»):
// a linear recipe goes in, a recipe on tracks comes out together with the places the model is
// not sure about. The server and the app parse the same schemas.

const LOCALES = ['uk', 'en', 'de', 'pt'] as const satisfies readonly RecipeLocale[];

// The longest recipe text the server accepts, to keep one call within the cost estimate
// (docs/05-open-questions.md, question 6).
export const MAX_RECIPE_TEXT = 12_000;

export type ParallelizeRequest =
  | { kind: 'text'; locale: RecipeLocale; title?: string; text: string }
  // `servingsUnknown`: the source does not say how many it serves, so the model estimates it from
  // the ingredient amounts (recipe base, decided 06.12.2026, Т50).
  | { kind: 'recipe'; recipe: Recipe; servingsUnknown?: boolean };

export const parallelizeRequestSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('text'),
    locale: z.enum(LOCALES),
    title: z.string().min(1).optional(),
    text: z.string().trim().min(1).max(MAX_RECIPE_TEXT),
  }),
  z.object({
    kind: z.literal('recipe'),
    recipe: recipeSchema,
    servingsUnknown: z.boolean().optional(),
  }),
]) satisfies z.ZodType<ParallelizeRequest>;

// What the model may be unsure about in one step; the editor highlights these on the plan check
// (E7) so the user looks at them first.
export const UNCERTAIN_FIELDS = ['duration', 'dependsOn', 'attention', 'track', 'process'] as const;
export type UncertainField = (typeof UNCERTAIN_FIELDS)[number];

export interface UncertainMark {
  stepId: string;
  field: UncertainField;
  // A short reason in the recipe's language, when the model gives one.
  note?: string;
}

export interface ParallelizeResult {
  recipe: Recipe;
  uncertain: UncertainMark[];
}

const uncertainMarkSchema = z.object({
  stepId: z.string().min(1),
  field: z.enum(UNCERTAIN_FIELDS),
  note: z.string().min(1).optional(),
});

export const parallelizeResultSchema = z.object({
  recipe: recipeSchema,
  uncertain: z.array(uncertainMarkSchema),
}) satisfies z.ZodType<ParallelizeResult>;

export type ParseParallelizeResult =
  { ok: true; result: ParallelizeResult } | { ok: false; error: string };

// Models sometimes write 0 for «to taste» instead of no amount; 0 of anything is no amount, so it
// is read as null rather than refusing the whole plan.
const withoutZeroAmounts = (input: unknown): unknown => {
  const recipe = (input as { recipe?: { ingredients?: unknown } } | null)?.recipe;
  if (!recipe || !Array.isArray(recipe.ingredients)) return input;
  return {
    ...(input as object),
    recipe: {
      ...recipe,
      ingredients: recipe.ingredients.map((ingredient: unknown) =>
        ingredient &&
        typeof ingredient === 'object' &&
        typeof (ingredient as { amount?: unknown }).amount === 'number' &&
        (ingredient as { amount: number }).amount <= 0
          ? { ...ingredient, amount: null }
          : ingredient,
      ),
    },
  };
};

// Models often time a step and forget its timer label (the quality run of 07.12.2026 refused
// answers for nothing else). The label only names the timer card, so the step's own title stands
// in for it rather than refusing the whole plan.
const withTimerLabels = (input: unknown): unknown => {
  const recipe = (input as { recipe?: { steps?: unknown } } | null)?.recipe;
  if (!recipe || !Array.isArray(recipe.steps)) return input;
  return {
    ...(input as object),
    recipe: {
      ...recipe,
      steps: recipe.steps.map((step: unknown) => {
        if (!step || typeof step !== 'object') return step;
        const { durationSec, timerLabel, title } = step as Record<string, unknown>;
        const needsLabel = typeof durationSec === 'number' && !timerLabel;
        return needsLabel && typeof title === 'string' && title.trim()
          ? { ...step, timerLabel: title.trim() }
          : step;
      }),
    },
  };
};

const describeIssue = (issue: RecipeIssue): string => {
  switch (issue.kind) {
    case 'duplicateId':
      return `id ${issue.id} is used twice`;
    case 'unknownTrack':
      return `step ${issue.stepId} is on unknown track ${issue.trackId}`;
    case 'unknownDependency':
      return `step ${issue.stepId} depends on unknown step ${issue.dependsOn}`;
    case 'unknownIngredient':
      return `step ${issue.stepId} uses unknown ingredient ${issue.ingredientId}`;
    case 'cycle':
      return `steps ${issue.stepIds.join(', ')} depend on each other in a cycle`;
    case 'timerWithoutLabel':
      return `step ${issue.stepId} has a duration but no timerLabel`;
  }
};

// The doubts E7 asks about. A doubt about attention («можна відійти») is never asked: a new cook
// does not know what it means, and the timer already says it (decision 11.12.2026). A timer is
// asked about only where one matters: a step that runs by itself (boiling, baking, resting) and
// already has the estimated time, so «Гаразд» can keep it as it is. A step that needs hands gets
// no doubt about its time; a time the model guessed for it is dropped with the doubt, as the cook
// would trust it.
export const settleDoubts = (result: ParallelizeResult): ParallelizeResult => {
  const stepsById = new Map(result.recipe.steps.map(step => [step.id, step]));
  const isTimerDoubt = (mark: UncertainMark) => {
    const step = stepsById.get(mark.stepId);
    return Boolean(step && step.attention === 'passive' && step.durationSec);
  };
  const dropped = result.uncertain.filter(mark => mark.field === 'duration' && !isTimerDoubt(mark));
  const asked = result.uncertain.filter(
    mark => mark.field !== 'attention' && !dropped.includes(mark),
  );
  if (asked.length === result.uncertain.length) return result;
  const untimed = new Set(dropped.map(mark => mark.stepId));
  return {
    recipe: {
      ...result.recipe,
      steps: result.recipe.steps.map(step => {
        if (!untimed.has(step.id) || !step.durationSec) return step;
        const { durationSec: _duration, timerLabel: _label, ...rest } = step;
        return rest;
      }),
    },
    uncertain: asked,
  };
};

// Shape first, then the graph rules: a cycle or an unknown id is as unusable as a missing field.
// The refusal names each step, so the retry knows what to fix.
// `isLenient` (the last attempt): a passive step the model gave no duration becomes a step that
// needs hands instead of losing the whole plan. A guessed number would be worse:
// the cook would trust the timer. The first attempt stays strict, so the model gets a chance to
// estimate the time itself.
export const parseParallelizeResult = (
  input: unknown,
  { isLenient = false }: { isLenient?: boolean } = {},
): ParseParallelizeResult => {
  const parsed = parallelizeResultSchema.safeParse(withTimerLabels(withoutZeroAmounts(input)));
  if (!parsed.success) return { ok: false, error: z.prettifyError(parsed.error) };
  const { recipe, uncertain } = parsed.data;
  const issues = validateRecipe(recipe);
  if (issues.length > 0) {
    return { ok: false, error: issues.map(describeIssue).join('; ') };
  }
  // A passive step is a timer; without a duration the cook has nothing to count down.
  const isUntimed = (step: Recipe['steps'][number]) =>
    step.attention === 'passive' && !step.durationSec;
  const untimed = recipe.steps.find(isUntimed);
  if (untimed && !isLenient) {
    const ids = recipe.steps.filter(isUntimed).map(step => step.id);
    return {
      ok: false,
      error:
        `passive step ${ids.join(', ')} has no duration; give each its durationSec: the time ` +
        'the source states, or an estimate with an uncertain mark',
    };
  }
  const stepIds = new Set(recipe.steps.map(step => step.id));
  const stray = uncertain.find(mark => !stepIds.has(mark.stepId));
  if (stray) return { ok: false, error: `uncertain mark for unknown step ${stray.stepId}` };
  if (!untimed) return { ok: true, result: settleDoubts({ recipe, uncertain }) };
  const demoted = recipe.steps.filter(isUntimed).map(step => step.id);
  return {
    ok: true,
    result: settleDoubts({
      recipe: {
        ...recipe,
        steps: recipe.steps.map(step =>
          demoted.includes(step.id) ? { ...step, attention: 'active' as const } : step,
        ),
      },
      uncertain,
    }),
  };
};
