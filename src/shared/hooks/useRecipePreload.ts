import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import type { RecipeLocale } from '~/domain/recipe/types';
import { preloadRecipes } from '~/shared/api/recipes';
import { useNetworkStore } from '~/shared/store/network';

// The whole recipes behind the previews of a list are loaded as soon as the list is known, so
// D1 opens with the recipe instead of a skeleton. Recipes on the device are not asked for;
// offline nothing is.
export const useRecipePreload = (ids: readonly string[]) => {
  const locale = useTranslation().i18n.language as RecipeLocale;
  const isOnline = useNetworkStore(state => state.isOnline);
  const key = ids.join(',');

  useEffect(() => {
    if (key && isOnline) void preloadRecipes(key.split(','), locale);
  }, [key, locale, isOnline]);
};
