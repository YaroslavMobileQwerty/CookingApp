import { z } from 'zod';

import { UNITS } from '~/domain/units/types';

import type { RecipeTranslation } from './translation';
import type { Recipe } from './types';

// The recipe as strict JSON (docs/10-implementation-plan.md, 1.1): what comes from storage, the
// bundled reference set and, later, AI answers is parsed here before anything trusts it. The
// graph rules (no cycles, known ids) live in `validate.ts`.

const id = z.string().min(1);

const heatSchema = z.union([
  z.enum(['low', 'medium', 'high']),
  z.object({ tempC: z.number().positive() }),
]);

const ingredientSchema = z.object({
  id,
  productId: z.string().optional(),
  name: z.string().min(1),
  amount: z.number().positive().nullable(),
  unit: z.enum(UNITS),
  group: z.string().optional(),
  optional: z.boolean(),
});

const trackSchema = z.object({
  id,
  kind: z.enum(['pot', 'pan', 'oven', 'board', 'bowl', 'kettle', 'grill', 'multicooker', 'other']),
  label: z.string().min(1),
});

const stepSchema = z.object({
  id,
  trackId: id,
  title: z.string().min(1),
  text: z.string(),
  photo: z
    .object({
      file: z.string().min(1),
      author: z.string().optional(),
      license: z.string().optional(),
      sourceUrl: z.string().optional(),
    })
    .optional(),
  timerLabel: z.string().min(1).optional(),
  ringLabel: z.string().min(1).optional(),
  actionLabel: z.string().min(1).optional(),
  process: z.enum([
    'boil',
    'simmer',
    'fry',
    'bake',
    'chop',
    'mix',
    'rest',
    'chill',
    'kettle',
    'other',
  ]),
  durationSec: z.number().int().positive().optional(),
  attention: z.enum(['active', 'passive']),
  heat: heatSchema.optional(),
  dependsOn: z.array(id),
  reminders: z
    .array(z.object({ everySec: z.number().int().positive(), text: z.string().min(1) }))
    .optional(),
  ingredientIds: z.array(id),
});

export const recipeSchema = z.object({
  id,
  authorId: z.string(),
  title: z.string().min(1),
  description: z.string(),
  coverPhoto: z.string().optional(),
  coverCredit: z
    .object({
      author: z.string().optional(),
      license: z.string().optional(),
      sourceUrl: z.string().optional(),
    })
    .optional(),
  coverBlurhash: z.string().optional(),
  servings: z.number().int().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
  cuisine: z.string().optional(),
  tags: z.array(z.string()),
  visibility: z.enum(['public', 'private']),
  locale: z.enum(['uk', 'en', 'de', 'pt']),
  source: z.object({
    type: z.enum(['manual', 'ai', 'import', 'api', 'fork']),
    url: z.string().optional(),
    parentRecipeId: z.string().optional(),
    provider: z.string().optional(),
    license: z.string().optional(),
    attribution: z.string().optional(),
    modified: z.boolean().optional(),
  }),
  ingredients: z.array(ingredientSchema),
  tracks: z.array(trackSchema).min(1),
  steps: z.array(stepSchema).min(1),
}) satisfies z.ZodType<Recipe>;

export type ParseResult = { ok: true; recipe: Recipe } | { ok: false; error: string };

export const parseRecipe = (input: unknown): ParseResult => {
  const result = recipeSchema.safeParse(input);
  if (result.success) return { ok: true, recipe: result.data };
  return { ok: false, error: z.prettifyError(result.error) };
};

const text = z.string().min(1);

export const recipeTranslationSchema = z.object({
  recipeId: id,
  locale: z.enum(['uk', 'en', 'de', 'pt']),
  title: text,
  description: z.string(),
  attribution: text.optional(),
  ingredients: z.record(id, z.object({ name: text, group: text.optional() })),
  tracks: z.record(id, text),
  steps: z.record(
    id,
    z.object({
      title: text,
      text: z.string(),
      timerLabel: text.optional(),
      ringLabel: text.optional(),
      actionLabel: text.optional(),
      reminders: z.array(text).optional(),
    }),
  ),
}) satisfies z.ZodType<RecipeTranslation>;

export type ParseTranslationResult =
  { ok: true; translation: RecipeTranslation } | { ok: false; error: string };

// A translation of a base recipe (`translation.ts`), parsed like the recipe itself.
export const parseRecipeTranslation = (input: unknown): ParseTranslationResult => {
  const result = recipeTranslationSchema.safeParse(input);
  if (result.success) return { ok: true, translation: result.data };
  return { ok: false, error: z.prettifyError(result.error) };
};
