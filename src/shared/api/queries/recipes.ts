import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { Recipe, RecipeLocale } from '~/domain/recipe/types';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useServerRecipesStore } from '~/shared/store/serverRecipes';

import { keys } from '~/shared/api/keys';
import { getRecipe, listDeviceRecipes, listStarterRecipes } from '~/shared/api/recipes';

// Recipes live on the device first: these queries run with or without the network
// (`networkMode: 'always'`), so F1 and the book open offline.
// The interface language is always one of the four recipe languages (`i18n/languages.ts`).
const useRecipeLocale = (): RecipeLocale => useTranslation().i18n.language as RecipeLocale;

// My own recipe is read from its store, so a change (visibility, a new edit) shows at once.
export const useRecipe = (id: string | undefined) => {
  const locale = useRecipeLocale();
  const own = useOwnRecipesStore(state => (id ? state.byId[id] : undefined));
  const query = useQuery({
    queryKey: keys.recipe.detail(id ?? '', locale),
    queryFn: () => getRecipe(id ?? '', locale),
    enabled: Boolean(id),
    networkMode: 'always',
    staleTime: Infinity,
  });
  // My own recipe is already on the device: it never waits for the reference lookup.
  return own
    ? { ...query, data: own as Recipe | null, isPending: false, isSuccess: true, isError: false }
    : query;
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
