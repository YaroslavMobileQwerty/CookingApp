import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Meal } from '~/domain/discover/today';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';
import {
  activeCount,
  activeFilters,
  emptyFilters,
  filterValueCode,
  removeFilter,
  type SearchFilters,
} from '~/domain/search/filters';
import { searchOnDevice } from '~/domain/search/match';
import { useProductCatalogue } from '~/shared/api/queries/products';
import { hitFromRecipe, type SearchHit, type SearchScope } from '~/shared/api/search';
import { useEverywhereSearch } from '~/shared/hooks/useEverywhereSearch';
import { useFilterLabel } from '~/shared/hooks/useFilterLabel';
import { type RecipeCardItem, useRecipeCardItems } from '~/shared/hooks/useRecipeCardItems';
import { track } from '~/shared/services/analytics';
import type {
  AddRecipeEverywhere,
  AddRecipeFilters,
  AddRecipeSection,
} from '~/widgets/AddRecipeSheet/types';
import type { FiltersSheetProps } from '~/widgets/FiltersSheet/types';

import type { TodayCard } from './useTodaySuggestions';

// The picker starts with no filter: the A3 «без…» chips already shape «На обід» and the search
// asks for them only when a person turns them on.
const NO_TASTES: FiltersSheetProps['fromTastes'] = [];

type PickedSection = 'book' | 'today' | 'starters' | 'search';

const chipKey = ({ filter, value }: { filter: string; value: string }) => `${filter}:${value}`;

interface RecipePickerInput {
  isOpen: boolean;
  book: readonly Recipe[];
  starters: readonly Recipe[];
  today: { meal: Meal; cards: readonly TodayCard[] };
  onClose: () => void;
}

// B1 · «Обрати рецепт» (docs/06-interactions/B-today.md; decision 11.12.2026, board
// «PickAFilters»): the book, the cards for the time of day and, with an empty book, the starter
// recipes; the field and the filters (C2) search the book and all recipes. A tap opens D1.
export const useRecipePicker = ({ isOpen, book, starters, today, onClose }: RecipePickerInput) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as RecipeLocale;
  const router = useRouter();
  const catalogue = useProductCatalogue();
  const labels = useFilterLabel();
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<SearchFilters>(() => emptyFilters(NO_TASTES));
  const [scope, setScope] = useState<SearchScope>('all');
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  const filterCount = activeCount(filters);
  const search = useEverywhereSearch(query, isOpen && scope === 'all', filters, filterCount > 0);
  const starterHits = useMemo(() => starters.map(hitFromRecipe), [starters]);
  const starterItems = useRecipeCardItems(starterHits);

  const open = (recipeId: string, section: PickedSection, position: number) => {
    track('home_picker_recipe_tapped', { recipe_id: recipeId, section, position });
    onClose();
    router.push({ pathname: '/recipe/[id]', params: { id: recipeId } });
  };

  const filterBook = useCallback(
    (recipes: Recipe[], text: string) =>
      searchOnDevice(recipes, text, filters, catalogue.find, locale),
    [filters, catalogue.find, locale],
  );

  const chips = useMemo(
    () => [
      ...(scope === 'all' ? [] : [{ key: 'scope', label: t(`search.scope.${scope}`) }]),
      ...activeFilters(filters).map(filter => ({
        key: chipKey(filter),
        label: labels.label(filter),
      })),
    ],
    [scope, filters, labels, t],
  );

  const filtersProps: AddRecipeFilters = {
    chips,
    onOpen: () => {
      track('filters_opened', { active_count: chips.length });
      setIsFiltersOpen(true);
    },
    onRemove: key => {
      if (key === 'scope') {
        setScope('all');
        track('search_scope_changed', { scope: 'all' });
        return;
      }
      const filter = activeFilters(filters).find(item => chipKey(item) === key);
      if (!filter) return;
      track('filter_removed', { filter: filter.filter, value: filterValueCode(filter) });
      setFilters(removeFilter(filters, filter));
    },
  };

  const everywhere: AddRecipeEverywhere | undefined =
    scope === 'all'
      ? {
          hits: search.hits,
          state: search.state,
          pendingId: null,
          onPick: (hit: SearchHit, position: number) => open(hit.id, 'search', position),
        }
      : undefined;

  const todaySection: AddRecipeSection = {
    key: 'today',
    title: t(`search.today.${today.meal}`),
    hint: t('home.picker.todayHint'),
    items: today.cards,
    onPick: (item: RecipeCardItem, position: number) => open(item.id, 'today', position),
  };
  const sections: AddRecipeSection[] =
    book.length > 0
      ? [todaySection]
      : [
          todaySection,
          {
            key: 'starters',
            title: t('home.picker.starters'),
            hint: t('home.picker.startersHint'),
            items: starterItems,
            onPick: (item: RecipeCardItem, position: number) => open(item.id, 'starters', position),
          },
        ];

  const filtersSheet: FiltersSheetProps = {
    isOpen: isFiltersOpen,
    applied: filters,
    fromTastes: NO_TASTES,
    scope,
    query,
    countOnDevice: next => searchOnDevice(book, query, next, catalogue.find, locale).length,
    labels,
    onApply: (next, nextScope) => {
      setIsFiltersOpen(false);
      if (nextScope !== scope) track('search_scope_changed', { scope: nextScope });
      setFilters(next);
      setScope(nextScope);
    },
    onReset: () => {
      setIsFiltersOpen(false);
      setFilters(emptyFilters(NO_TASTES));
      setScope('all');
    },
    onDismiss: () => setIsFiltersOpen(false),
  };

  // Closing the picker starts it over next time.
  const reset = () => {
    setQuery('');
    setFilters(emptyFilters(NO_TASTES));
    setScope('all');
  };

  return {
    sheet: {
      recipes: [...book],
      onPick: (recipe: Recipe, position: number) => open(recipe.id, 'book', position),
      onQueryChange: setQuery,
      everywhere,
      filters: filtersProps,
      filterBook,
      sections,
      bookTitle: t('home.picker.fromBook'),
      emptyBookHint: t('home.picker.emptyBook'),
    },
    filtersSheet,
    reset,
  };
};
