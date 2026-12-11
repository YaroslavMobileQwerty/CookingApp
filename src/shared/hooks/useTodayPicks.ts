import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { negativeFromTastes } from '~/domain/discover/moods';
import { type Meal, mealAt, pickToday } from '~/domain/discover/today';
import type { RecipeLocale } from '~/domain/recipe/types';
import { useDeviceRecipes } from '~/shared/api/queries/recipes';
import { useTodayPool } from '~/shared/api/queries/search';
import { todayPoolOnDevice } from '~/shared/api/search';
import { type RecipeCardItem, useRecipeCardItems } from '~/shared/hooks/useRecipeCardItems';
import { useRecipePreload } from '~/shared/hooks/useRecipePreload';
import { useHistoryStore } from '~/shared/store/history';
import { useNetworkStore } from '~/shared/store/network';
import { usePreferencesStore } from '~/shared/store/preferences';

export interface TodayPicks {
  // The meal of `openedAt`: «На сніданок / На обід / На вечерю».
  meal: Meal;
  items: RecipeCardItem[];
  isLoading: boolean;
  // Online, the server's pool did not come.
  isFailed: boolean;
}

// The recipes for the time of day (B1 «Що приготувати сьогодні», C1 «Початковий стан»): picked
// by `pickToday` for the moment the screen opened: they stay put while it is open, and a new
// `openedAt` gives other ones. Online the
// pool is the server's base; offline it is the recipes on the device, and the screen never waits
// for the network. Nothing is asked while `isShown` is false.
export const useTodayPicks = (openedAt: number, isShown: boolean): TodayPicks => {
  const { i18n } = useTranslation();
  const locale = i18n.language as RecipeLocale;
  const tastes = usePreferencesStore(state => state.tastes);
  const isOnline = useNetworkStore(state => state.isOnline);
  const history = useHistoryStore(state => state.entries);
  const device = useDeviceRecipes();

  const without = useMemo(() => negativeFromTastes(tastes), [tastes]);
  const server = useTodayPool(without, isOnline && isShown);
  const devicePool = useMemo(
    () => (isOnline || !device.data ? undefined : todayPoolOnDevice(device.data, without, locale)),
    [isOnline, device.data, without, locale],
  );
  const pool = isOnline ? server.data : devicePool;
  const meal = mealAt(openedAt);

  const picks = useMemo(
    () =>
      pool
        ? pickToday(pool, {
            meal,
            cuisines: tastes.cuisines,
            cooked: new Set(history.map(entry => entry.recipeId)),
            seed: String(openedAt),
          })
        : [],
    [pool, meal, openedAt, tastes.cuisines, history],
  );
  const items = useRecipeCardItems(picks);
  // A pick opens at once (D1 without a skeleton).
  useRecipePreload(items.map(item => item.id));

  return {
    meal,
    items,
    isLoading: isOnline ? server.isPending : device.isPending,
    isFailed: isOnline && server.isError,
  };
};
