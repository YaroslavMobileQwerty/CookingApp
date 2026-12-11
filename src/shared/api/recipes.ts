import { isServerId } from '~/domain/moderation/reports';
import { parseRecipe, parseRecipeTranslation } from '~/domain/recipe/schema';
import { translateRecipe, type RecipeTranslation } from '~/domain/recipe/translation';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';
import { isCookable } from '~/domain/recipe/validate';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';
import { REFERENCE_TRANSLATIONS } from '~/shared/data/referenceRecipes/translations';
import { reportError } from '~/shared/services/crashReporting';
import { useCollectionsStore } from '~/shared/store/collections';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useServerRecipesStore } from '~/shared/store/serverRecipes';

import { getSupabase } from './client';
import { recipeFromRows, type RecipeRows } from './recipeRows';
import type { Json } from './types.gen';

// Recipes source. Until the recipes table exists (plan 2.1) this is a stand-in over the bundled
// reference set: everything is on the device, so cooking and the book work without the network.
// A recipe that fails to parse or validate is left out and reported, never shown half-broken.
// Base recipes come in every release language (docs/05-open-questions.md, 34): a recipe is
// shown in the reader's language when it has that translation, otherwise in its own.

let originals: Recipe[] | null = null;
const translated = new Map<RecipeLocale, Recipe[]>();

const loadOriginals = (): Recipe[] => {
  if (originals) return originals;
  originals = REFERENCE_RECIPES.flatMap(input => {
    const result = parseRecipe(input);
    if (!result.ok) {
      reportError(new Error(result.error), 'recipes.parse');
      return [];
    }
    if (!isCookable(result.recipe)) {
      reportError(new Error(`Recipe ${result.recipe.id} is not cookable`), 'recipes.validate');
      return [];
    }
    return [result.recipe];
  });
  return originals;
};

const translationsFor = (locale: RecipeLocale): Map<string, RecipeTranslation> => {
  const inputs = locale === 'uk' ? [] : REFERENCE_TRANSLATIONS[locale];
  const byRecipe = new Map<string, RecipeTranslation>();
  inputs.forEach(input => {
    const result = parseRecipeTranslation(input);
    if (result.ok) byRecipe.set(result.translation.recipeId, result.translation);
    else reportError(new Error(result.error), 'recipes.translation');
  });
  return byRecipe;
};

const loadReference = (locale: RecipeLocale): Recipe[] => {
  const ready = translated.get(locale);
  if (ready) return ready;
  const translations = translationsFor(locale);
  const recipes = loadOriginals().map(recipe => {
    const translation = recipe.locale === locale ? undefined : translations.get(recipe.id);
    return translation ? translateRecipe(recipe, translation) : recipe;
  });
  translated.set(locale, recipes);
  return recipes;
};

// The user's own recipes are on the device whole and stay in the language they were written in.
const ownRecipes = (): Recipe[] => Object.values(useOwnRecipesStore.getState().byId);

// A recipe row with its parts, in the reader's language when the recipe has that translation.
// Null when the rows do not make a recipe (reported).
const assembleServerRecipe = (
  rows: RecipeRows,
  translation: Json | undefined,
  locale: RecipeLocale,
): Recipe | null => {
  const parsed = recipeFromRows(rows);
  if (!parsed.ok) {
    reportError(new Error(parsed.error), 'recipes.server');
    return null;
  }
  if (translation === undefined || parsed.recipe.locale === locale) return parsed.recipe;
  const words = parseRecipeTranslation(translation);
  return words.ok ? translateRecipe(parsed.recipe, words.translation) : parsed.recipe;
};

// Someone else's recipe from C1 (plan 4.2): read through the row level security of 4.2, so only a
// public approved recipe of someone not blocked comes back; in the reader's language when the
// recipe has that translation. Null when the server has no such recipe for this reader.
export const getServerRecipe = async (id: string, locale: RecipeLocale): Promise<Recipe | null> => {
  const supabase = getSupabase();
  if (!supabase || !isServerId(id)) return null;
  const [recipe, tracks, ingredients, steps, translation] = await Promise.all([
    supabase.from('recipes').select('*').eq('id', id).is('deleted_at', null).maybeSingle(),
    supabase.from('recipe_tracks').select('*').eq('recipe_id', id),
    supabase.from('recipe_ingredients').select('*').eq('recipe_id', id),
    supabase.from('recipe_steps').select('*').eq('recipe_id', id),
    supabase
      .from('recipe_translations')
      .select('content')
      .eq('recipe_id', id)
      .eq('locale', locale)
      .maybeSingle(),
  ]);
  const failed = [recipe, tracks, ingredients, steps, translation].find(result => result.error);
  if (failed?.error) throw new Error(failed.error.message);
  if (!recipe.data) return null;
  return assembleServerRecipe(
    {
      recipe: recipe.data,
      tracks: tracks.data ?? [],
      ingredients: ingredients.data ?? [],
      steps: steps.data ?? [],
    },
    translation.data?.content,
    locale,
  );
};

// Several recipes of C1 at once, in one request per table: the previews on screen load the whole
// recipe, so opening one shows it at once (`preloadRecipes`).
export const getServerRecipes = async (
  ids: readonly string[],
  locale: RecipeLocale,
): Promise<Recipe[]> => {
  const supabase = getSupabase();
  const wanted = ids.filter(id => isServerId(id));
  if (!supabase || wanted.length === 0) return [];
  const [recipes, tracks, ingredients, steps, translations] = await Promise.all([
    supabase.from('recipes').select('*').in('id', wanted).is('deleted_at', null),
    supabase.from('recipe_tracks').select('*').in('recipe_id', wanted),
    supabase.from('recipe_ingredients').select('*').in('recipe_id', wanted),
    supabase.from('recipe_steps').select('*').in('recipe_id', wanted),
    supabase
      .from('recipe_translations')
      .select('recipe_id, content')
      .in('recipe_id', wanted)
      .eq('locale', locale),
  ]);
  const failed = [recipes, tracks, ingredients, steps, translations].find(result => result.error);
  if (failed?.error) throw new Error(failed.error.message);
  const of = <T extends { recipe_id: string }>(rows: T[] | null, id: string): T[] =>
    (rows ?? []).filter(row => row.recipe_id === id);
  return (recipes.data ?? []).flatMap(row => {
    const recipe = assembleServerRecipe(
      {
        recipe: row,
        tracks: of(tracks.data, row.id),
        ingredients: of(ingredients.data, row.id),
        steps: of(steps.data, row.id),
      },
      (translations.data ?? []).find(item => item.recipe_id === row.id)?.content,
      locale,
    );
    return recipe ? [recipe] : [];
  });
};

// Recipes loaded with their previews, for this run of the app only: opening one shows it at once,
// and it is kept on the device then, as any opened recipe is. Fresh for a few minutes; after that
// opening asks the server again.
export const PRELOAD_FRESH_MS = 5 * 60 * 1000;
const PRELOAD_BATCH = 20;
const preloaded = new Map<string, { recipe: Recipe; at: number; locale: RecipeLocale }>();

const freshPreload = (id: string, locale: RecipeLocale): Recipe | undefined => {
  const item = preloaded.get(id);
  return item && item.locale === locale && Date.now() - item.at < PRELOAD_FRESH_MS
    ? item.recipe
    : undefined;
};

// Saved recipes and those in a collection stay on the device for good.
const keptIds = (): string[] => [
  ...Object.keys(useSavedRecipesStore.getState().byId),
  ...Object.values(useCollectionsStore.getState().byId).flatMap(item => item.recipeIds),
];

// The server's copy when it answers, the device's when it does not (offline, or the request
// failed). A recipe the server no longer shows this reader is gone from the device too.
const openServerRecipe = async (id: string, locale: RecipeLocale): Promise<Recipe | null> => {
  const ready = freshPreload(id, locale);
  if (ready) {
    useServerRecipesStore.getState().remember(ready, keptIds());
    return ready;
  }
  const cached = useServerRecipesStore.getState().byId[id];
  try {
    const fresh = await getServerRecipe(id, locale);
    if (fresh) useServerRecipesStore.getState().remember(fresh, keptIds());
    else if (cached && getSupabase()) useServerRecipesStore.getState().forget(id);
    return fresh ?? (getSupabase() ? null : (cached ?? null));
  } catch (error) {
    if (cached) return cached;
    throw error;
  }
};

export const getRecipe = async (id: string, locale: RecipeLocale): Promise<Recipe | null> =>
  useOwnRecipesStore.getState().byId[id] ??
  loadReference(locale).find(recipe => recipe.id === id) ??
  (await openServerRecipe(id, locale));

// What the device can show at once, without waiting: my recipe, one of the base, someone else's
// that was opened or preloaded. D1 shows it while the server's copy is asked for.
export const peekRecipe = (id: string, locale: RecipeLocale): Recipe | undefined =>
  useOwnRecipesStore.getState().byId[id] ??
  loadReference(locale).find(recipe => recipe.id === id) ??
  freshPreload(id, locale) ??
  useServerRecipesStore.getState().byId[id];

// C1, C5, B1 «Що приготувати сьогодні»: the recipes behind the previews on screen, loaded in
// batches before any is tapped. Recipes already on the device are skipped; a failure is quiet
// (opening the recipe asks again).
export const rememberPreloaded = (recipes: readonly Recipe[], locale: RecipeLocale) => {
  const at = Date.now();
  recipes.forEach(recipe => preloaded.set(recipe.id, { recipe, at, locale }));
};

export const preloadRecipes = async (ids: readonly string[], locale: RecipeLocale) => {
  const wanted = [...new Set(ids)].filter(id => isServerId(id) && !peekRecipe(id, locale));
  for (let start = 0; start < wanted.length; start += PRELOAD_BATCH) {
    try {
      rememberPreloaded(
        await getServerRecipes(wanted.slice(start, start + PRELOAD_BATCH), locale),
        locale,
      );
    } catch {
      return;
    }
  }
};

// The recipes that ship with the app: B1 «Почати готування» offers them while the book is empty,
// and saved base recipes are read from here.
export const listStarterRecipes = async (locale: RecipeLocale): Promise<Recipe[]> =>
  loadReference(locale);

// Everything that opens without the network: my recipes and the ones shipped with the app (B1
// «Продовжити» keeps any recipe that was opened, saved or not).
export const listDeviceRecipes = async (locale: RecipeLocale): Promise<Recipe[]> => [
  ...ownRecipes(),
  ...loadReference(locale),
  ...Object.values(useServerRecipesStore.getState().byId),
];
