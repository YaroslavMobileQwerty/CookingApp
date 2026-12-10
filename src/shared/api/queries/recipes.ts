import {
  type QueryObserverResult,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { isServerId } from '~/domain/moderation/reports';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useServerRecipesStore } from '~/shared/store/serverRecipes';

import { keys } from '~/shared/api/keys';
import { getRecipe, listDeviceRecipes, listStarterRecipes, peekRecipe } from '~/shared/api/recipes';

// Recipes live on the device first: these queries run with or without the network
// (`networkMode: 'always'`), so F1 and the book open offline.
// The interface language is always one of the four recipe languages (`i18n/languages.ts`).
const useRecipeLocale = (): RecipeLocale => useTranslation().i18n.language as RecipeLocale;

// My own recipe is read from its store, so a change (visibility, a new edit) shows at once. A
// recipe the device already has (of the base, opened before, preloaded with its preview) shows
// at once while the server's copy is asked for: D1 opens without a skeleton.
export const useRecipe = (id: string | undefined) => {
  const locale = useRecipeLocale();
  const own = useOwnRecipesStore(state => (id ? state.byId[id] : undefined));
  const query = useQuery({
    queryKey: keys.recipe.detail(id ?? '', locale),
    queryFn: () => getRecipe(id ?? '', locale),
    placeholderData: () => (id ? peekRecipe(id, locale) : undefined),
    enabled: Boolean(id),
    networkMode: 'always',
    staleTime: Infinity,
  });
  // My own recipe is already on the device: it never waits for the reference lookup.
  return own
    ? { ...query, data: own as Recipe | null, isPending: false, isSuccess: true, isError: false }
    : query;
};

// F1 «Усі рецепти»: one recipe loaded when it is picked, into the same cache D1 reads. `null`
// when the server has no such recipe for the reader.
export const useLoadRecipe = () => {
  const locale = useRecipeLocale();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      client.fetchQuery({
        queryKey: keys.recipe.detail(id, locale),
        queryFn: () => getRecipe(id, locale),
        staleTime: Infinity,
      }),
  });
};

export const useStarterRecipes = () => {
  const locale = useRecipeLocale();
  return useQuery({
    queryKey: keys.recipe.starters(locale),
    queryFn: () => listStarterRecipes(locale),
    networkMode: 'always',
    staleTime: Infinity,
  });
};

export const useDeviceRecipes = () => {
  const locale = useRecipeLocale();
  return useQuery({
    queryKey: keys.recipe.device(locale),
    queryFn: () => listDeviceRecipes(locale),
    networkMode: 'always',
    staleTime: Infinity,
  });
};

export interface BookRecipes {
  // My recipes, newest first by when they came into the book; undefined while loading.
  own: { recipe: Recipe; addedAt: number }[];
  saved: { recipe: Recipe; addedAt: number }[];
}

// H1 · «Книга»: what I wrote and rewrote, and what I saved. Read from the stores, so a save or a
// delete shows at once. A saved recipe that is not on the device is left out until sync brings it.
export const useBook = () => {
  const starters = useStarterRecipes();
  const ownById = useOwnRecipesStore(state => state.byId);
  const ownAddedAt = useOwnRecipesStore(state => state.addedAt);
  const savedAt = useSavedRecipesStore(state => state.byId);
  // Other people's recipes saved from C1 (plan 4.2), kept on the device.
  const serverById = useServerRecipesStore(state => state.byId);
  const data = useMemo<BookRecipes | undefined>(() => {
    if (!starters.data) return undefined;
    const byId = new Map(starters.data.map(recipe => [recipe.id, recipe]));
    return {
      own: Object.values(ownById).map(recipe => ({
        recipe,
        addedAt: ownAddedAt[recipe.id] ?? 0,
      })),
      saved: Object.entries(savedAt).flatMap(([id, addedAt]) => {
        const recipe = ownById[id] ? undefined : (byId.get(id) ?? serverById[id]);
        return recipe ? [{ recipe, addedAt }] : [];
      }),
    };
  }, [starters.data, ownById, ownAddedAt, savedAt, serverById]);
  return { data, isPending: starters.isPending };
};

// F1 «Додати ще страву», B1 «Почати готування»: the recipes of the book as a flat list.
export const useBookRecipes = () => {
  const book = useBook();
  const data = useMemo(
    () => (book.data ? [...book.data.own, ...book.data.saved].map(item => item.recipe) : undefined),
    [book.data],
  );
  return { data, isPending: book.isPending };
};

const recipesOf = (results: QueryObserverResult<Recipe | null>[]): Recipe[] =>
  results.flatMap(result => (result.data ? [result.data] : []));

// H1 «Нещодавно готували», H3 «Історія готувань»: the recipes behind a list of ids, for their
// covers and processes. What is on the device comes at once; someone else's recipe that is not
// kept here is asked for once (offline it stays without a cover).
export const useRecipesById = (ids: readonly string[]): ReadonlyMap<string, Recipe> => {
  const locale = useRecipeLocale();
  const starters = useStarterRecipes();
  const ownById = useOwnRecipesStore(state => state.byId);
  const serverById = useServerRecipesStore(state => state.byId);
  const known = useMemo(
    () =>
      new Map<string, Recipe>([
        ...(starters.data ?? []).map(recipe => [recipe.id, recipe] as const),
        ...Object.values(serverById).map(recipe => [recipe.id, recipe] as const),
        ...Object.values(ownById).map(recipe => [recipe.id, recipe] as const),
      ]),
    [starters.data, serverById, ownById],
  );
  const missingKey = [...new Set(ids)].filter(id => !known.has(id) && isServerId(id)).join(',');
  const fetched = useQueries({
    queries: (missingKey ? missingKey.split(',') : []).map(id => ({
      queryKey: keys.recipe.detail(id, locale),
      queryFn: () => getRecipe(id, locale),
      networkMode: 'always' as const,
      staleTime: Infinity,
    })),
    combine: recipesOf,
  });
  return useMemo(() => {
    if (fetched.length === 0) return known;
    const all = new Map(known);
    fetched.forEach(recipe => all.set(recipe.id, recipe));
    return all;
  }, [known, fetched]);
};
