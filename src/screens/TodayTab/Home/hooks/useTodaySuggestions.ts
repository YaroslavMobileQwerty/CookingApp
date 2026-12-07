import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { negativeFromTastes } from '~/domain/discover/moods';
import { dayKey, mealAt, pickToday } from '~/domain/discover/today';
import type { RecipeLocale } from '~/domain/recipe/types';
import { useDeviceRecipes } from '~/shared/api/queries/recipes';
import { useTodayPool } from '~/shared/api/queries/search';
import { getRecipe } from '~/shared/api/recipes';
import { todayPoolOnDevice } from '~/shared/api/search';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { type RecipeCardItem, useRecipeCardItems } from '~/shared/hooks/useRecipeCardItems';
import { track } from '~/shared/services/analytics';
import { saveRecipe, unsaveRecipe } from '~/shared/services/book';
import { feedback } from '~/shared/services/haptics';
import { useHistoryStore } from '~/shared/store/history';
import { useNetworkStore } from '~/shared/store/network';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';

export interface TodayCard extends RecipeCardItem {
  // Undefined for my own recipe: it has no bookmark.
  isSaved?: boolean;
}

// `hidden` stands for both «nothing to show» and «the server failed»: the section keeps only
// «Не знаю, що хочу».
export type TodayState = 'loading' | 'cards' | 'hidden';

// B1 · «Що приготувати сьогодні»: three cards picked by `pickToday` for the moment the screen
// opened, so they stay put while it is open. Online the pool is the server's base; offline it is
// the recipes on the device, and the screen never waits for the network. Nothing is asked while
// the section is not shown.
export const useTodaySuggestions = (openedAt: number, isShown: boolean) => {
  const { i18n } = useTranslation();
  const locale = i18n.language as RecipeLocale;
  const router = useRouter();
  const { guardBook } = useLimitGates();
  const tastes = usePreferencesStore(state => state.tastes);
  const isOnline = useNetworkStore(state => state.isOnline);
  const history = useHistoryStore(state => state.entries);
  const savedById = useSavedRecipesStore(state => state.byId);
  const ownById = useOwnRecipesStore(state => state.byId);
  const device = useDeviceRecipes();

  const without = useMemo(() => negativeFromTastes(tastes), [tastes]);
  const server = useTodayPool(without, isOnline && isShown);
  const devicePool = useMemo(
    () => (isOnline || !device.data ? undefined : todayPoolOnDevice(device.data, without, locale)),
    [isOnline, device.data, without, locale],
  );
  const pool = isOnline ? server.data : devicePool;

  const picks = useMemo(
    () =>
      pool
        ? pickToday(pool, {
            meal: mealAt(openedAt),
            cuisines: tastes.cuisines,
            cooked: new Set(history.map(entry => entry.recipeId)),
            day: dayKey(openedAt),
          })
        : [],
    [pool, openedAt, tastes.cuisines, history],
  );
  const items = useRecipeCardItems(picks);
  const cards = useMemo<TodayCard[]>(
    () =>
      items.map(item => ({
        ...item,
        isSaved: ownById[item.id] ? undefined : savedById[item.id] !== undefined,
      })),
    [items, ownById, savedById],
  );

  const isLoading = isOnline ? server.isPending : device.isPending;
  const state: TodayState = isLoading
    ? 'loading'
    : (isOnline && server.isError) || cards.length === 0
      ? 'hidden'
      : 'cards';

  // B1 · «Картка рецепта»: D1.
  const open = (card: TodayCard, position: number) => {
    track('home_suggestion_tapped', { recipe_id: card.id, position });
    router.push({ pathname: '/recipe/[id]', params: { id: card.id } });
  };

  // B1 · «Закладка на картці» (README «Картка рецепта»): fills at once; a saved recipe is kept on
  // the device.
  const toggleSaved = (card: TodayCard) => {
    feedback('light');
    if (card.isSaved) {
      unsaveRecipe(card.id, Date.now());
      track('recipe_unsaved', { recipe_id: card.id, source: 'home' });
      return;
    }
    guardBook(() => {
      saveRecipe(card.id, Date.now());
      track('recipe_saved', { recipe_id: card.id, source: 'home' });
      void getRecipe(card.id, locale);
    });
  };

  return { state, cards, open, toggleSaved };
};
