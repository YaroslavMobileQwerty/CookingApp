import {
  checkTranslation,
  copyTranslation,
  type RecipeTranslation,
} from '~/domain/recipe/translation';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';

// Stage 5: the words of the recipe in every other release language (docs/05-open-questions.md,
// 11 and 34). A model translates and a second pass checks; on top of that the pipeline checks the
// shape itself, so a translation that lost a step or changed a number is never loaded.

// The check lives in the domain: the app's «Перекласти» (D1) runs it too.
export { checkTranslation };

export const RELEASE_LOCALES: RecipeLocale[] = ['uk', 'en', 'de', 'pt'];

export interface Translator {
  id: string;
  translate: (recipe: Recipe, locale: RecipeLocale) => Promise<RecipeTranslation>;
  // The second pass: problems a reader would notice, empty when the translation reads right.
  review: (recipe: Recipe, translation: RecipeTranslation) => Promise<string[]>;
}

export const targetLocales = (recipe: Recipe): RecipeLocale[] =>
  RELEASE_LOCALES.filter(locale => locale !== recipe.locale);

// Stand-in until a model provider is chosen (docs/owner-questions.md, ПЛ5): it copies the words
// unchanged, so the rest of the pipeline can run end to end. Its output is never loaded: the run
// refuses translations from `mock` outside a dry run.
export const mockTranslator: Translator = {
  id: 'mock',
  translate: async (recipe, locale) => copyTranslation(recipe, locale),
  review: async () => [],
};

export const translateRecipeAll = async (
  recipe: Recipe,
  translator: Translator,
): Promise<
  Partial<Record<RecipeLocale, { translation: RecipeTranslation; problems: string[] }>>
> => {
  const result: Partial<
    Record<RecipeLocale, { translation: RecipeTranslation; problems: string[] }>
  > = {};
  for (const locale of targetLocales(recipe)) {
    const translation = await translator.translate(recipe, locale);
    const problems = [
      ...checkTranslation(recipe, translation),
      ...(await translator.review(recipe, translation)),
    ];
    result[locale] = { translation, problems };
  }
  return result;
};
