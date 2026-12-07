import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

import { parseRecipe, parseRecipeTranslation } from '~/domain/recipe/schema';
import { missingTranslations, translateRecipe } from '~/domain/recipe/translation';
import { validateRecipe } from '~/domain/recipe/validate';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';
import { REFERENCE_TRANSLATIONS } from '~/shared/data/referenceRecipes/translations';

// docs/05-open-questions.md, 34: base recipes are stored in every release language, so nothing on
// a recipe is shown in Ukrainian to someone who reads the app in English, German or Portuguese.
const FOLDER = join(__dirname, '../referenceRecipes/translations');
const LOCALES = ['en', 'de', 'pt'] as const;
const CYRILLIC = /[Ѐ-ӿ]/;

const recipes = REFERENCE_RECIPES.map(input => {
  const parsed = parseRecipe(input);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.recipe;
});

const filesOf = (locale: string) =>
  readdirSync(join(FOLDER, locale)).filter(file => file.endsWith('.json'));

const cases = LOCALES.flatMap(locale =>
  filesOf(locale).map(file => [`${locale}/${file}`, locale, file] as const),
);

describe('reference recipe translations', () => {
  it.each(cases)('%s covers its recipe and cooks the same', (_name, locale, file) => {
    const parsed = parseRecipeTranslation(
      JSON.parse(readFileSync(join(FOLDER, locale, file), 'utf8')),
    );
    if (!parsed.ok) throw new Error(parsed.error);
    const { translation } = parsed;
    expect(translation.locale).toBe(locale);

    const recipe = recipes.find(candidate => candidate.id === translation.recipeId);
    if (!recipe) throw new Error(`No recipe ${translation.recipeId}`);

    expect(missingTranslations(recipe, translation)).toEqual([]);
    const translated = translateRecipe(recipe, translation);
    expect(validateRecipe(translated)).toEqual([]);
    // Ids the recipe does not have would be dropped silently.
    expect(Object.keys(translation.steps).sort()).toEqual(recipe.steps.map(s => s.id).sort());
    expect(Object.keys(translation.ingredients).sort()).toEqual(
      recipe.ingredients.map(i => i.id).sort(),
    );
    expect(Object.keys(translation.tracks).sort()).toEqual(recipe.tracks.map(t => t.id).sort());
    expect(JSON.stringify(translation)).not.toMatch(CYRILLIC);
  });

  it.each(LOCALES)('every recipe has a %s translation, and the app bundles it', locale => {
    const onDisk = filesOf(locale).map(
      file =>
        (JSON.parse(readFileSync(join(FOLDER, locale, file), 'utf8')) as { recipeId: string })
          .recipeId,
    );
    expect(onDisk.sort()).toEqual(recipes.map(recipe => recipe.id).sort());

    const bundled = REFERENCE_TRANSLATIONS[locale].map(
      input => (input as { recipeId: string }).recipeId,
    );
    expect(bundled.sort()).toEqual(onDisk.sort());
  });
});
