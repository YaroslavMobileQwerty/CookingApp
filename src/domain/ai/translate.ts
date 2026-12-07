import { z } from 'zod';

import { recipeSchema, recipeTranslationSchema } from '~/domain/recipe/schema';
import { checkTranslation, type RecipeTranslation } from '~/domain/recipe/translation';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';

// D1 «Перекласти» (docs/06-interactions/D-recipe.md): a user's recipe in the app's language. Only
// the words come back, keyed by the recipe's ids (`RecipeTranslation`), so amounts, times and the
// step graph stay the author's.

const LOCALES = ['uk', 'en', 'de', 'pt'] as const satisfies readonly RecipeLocale[];

export interface TranslateRequest {
  recipe: Recipe;
  target: RecipeLocale;
}

export const translateRequestSchema = z
  .object({ recipe: recipeSchema, target: z.enum(LOCALES) })
  .refine(request => request.recipe.locale !== request.target, {
    message: 'the recipe is already in this language',
  }) satisfies z.ZodType<TranslateRequest>;

export const translateResultSchema = recipeTranslationSchema;

export type ParseTranslateResult =
  { ok: true; translation: RecipeTranslation } | { ok: false; error: string };

// Shape first, then the same check the recipe-base pipeline runs: every word covered, no number
// changed in a step's text, for this recipe and this language.
export const parseTranslateResult = (
  input: unknown,
  request: TranslateRequest,
): ParseTranslateResult => {
  const parsed = translateResultSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: z.prettifyError(parsed.error) };
  const translation = parsed.data;
  if (translation.locale !== request.target) {
    return { ok: false, error: `locale ${translation.locale}` };
  }
  const problems = checkTranslation(request.recipe, translation);
  if (problems.length > 0) return { ok: false, error: problems.join(', ') };
  return { ok: true, translation };
};

// The button shows on someone's own recipe in another language than the app's. Recipes of the
// base are translated already and never show it.
export const canTranslate = (
  recipe: Pick<Recipe, 'locale'>,
  appLocale: RecipeLocale,
  isBaseRecipe: boolean,
): boolean => !isBaseRecipe && recipe.locale !== appLocale;
