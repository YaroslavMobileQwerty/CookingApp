import { z } from 'zod';

import { recipeSchema } from '~/domain/recipe/schema';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';
import { validateRecipe } from '~/domain/recipe/validate';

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

// Shape first, then the graph rules: a cycle or an unknown id is as unusable as a missing field.
export const parseParallelizeResult = (input: unknown): ParseParallelizeResult => {
  const parsed = parallelizeResultSchema.safeParse(withoutZeroAmounts(input));
  if (!parsed.success) return { ok: false, error: z.prettifyError(parsed.error) };
  const { recipe, uncertain } = parsed.data;
  const issues = validateRecipe(recipe);
  if (issues.length > 0) {
    return { ok: false, error: issues.map(issue => issue.kind).join(', ') };
  }
  // A passive step is a timer; without a duration the cook has nothing to count down.
  const untimed = recipe.steps.find(step => step.attention === 'passive' && !step.durationSec);
  if (untimed) return { ok: false, error: `passive step ${untimed.id} has no duration` };
  const stepIds = new Set(recipe.steps.map(step => step.id));
  const stray = uncertain.find(mark => !stepIds.has(mark.stepId));
  if (stray) return { ok: false, error: `uncertain mark for unknown step ${stray.stepId}` };
  return { ok: true, result: { recipe, uncertain } };
};
