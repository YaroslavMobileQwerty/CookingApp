import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { RecipeLocale } from '~/domain/recipe/types';
import { getRecipe } from '~/shared/api/recipes';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import type { RecipeCardItem } from '~/shared/hooks/useRecipeCardItems';
import { useTodayPicks } from '~/shared/hooks/useTodayPicks';
import { track } from '~/shared/services/analytics';
import { saveRecipe, unsaveRecipe } from '~/shared/services/book';
import { feedback } from '~/shared/services/haptics';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';

export interface TodayCard extends RecipeCardItem {
  // Undefined for my own recipe: it has no bookmark.
  isSaved?: boolean;
}

// `hidden` stands for both «nothing to show» and «the server failed»: the section is not drawn.
export type TodayState = 'loading' | 'cards' | 'hidden';

// B1 · «Що приготувати сьогодні»: three cards for the time of day (`useTodayPicks`), with the
// bookmark and the way into D1.
export const useTodaySuggestions = (openedAt: number, isShown: boolean) => {
  const { i18n } = useTranslation();
  const locale = i18n.language as RecipeLocale;
  const router = useRouter();
  const { guardBook } = useLimitGates();
  const savedById = useSavedRecipesStore(state => state.byId);
  const ownById = useOwnRecipesStore(state => state.byId);
  const { items, meal, isLoading, isFailed } = useTodayPicks(openedAt, isShown);
  const cards = useMemo<TodayCard[]>(
    () =>
      items.map(item => ({
        ...item,
        isSaved: ownById[item.id] ? undefined : savedById[item.id] !== undefined,
      })),
    [items, ownById, savedById],
  );

  const state: TodayState = isLoading
    ? 'loading'
    : isFailed || cards.length === 0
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

  return { state, meal, cards, open, toggleSaved };
};
