import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { DiscoverQuery } from '~/domain/discover/match';
import type { NegativeChip } from '~/domain/discover/moods';
import type { RecipeLocale } from '~/domain/recipe/types';
import type { SearchFilters } from '~/domain/search/filters';
import { SUGGEST_MIN_LENGTH } from '~/domain/search/match';

import { listDiscoverCandidates } from '~/shared/api/discover';
import { PRELOAD_FRESH_MS } from '~/shared/api/recipes';
import { keys } from '~/shared/api/keys';
import {
  listTodayPool,
  SEARCH_PAGE_SIZE,
  searchRecipes,
  type ServerScope,
  suggestRecipeTitles,
} from '~/shared/api/search';

// C1 · «Усі»: the server search, twenty to a page (plan 4.2). Search needs the network; the
// screen checks it before it sends a query.
const useLocale = (): RecipeLocale => useTranslation().i18n.language as RecipeLocale;

export const useSearchResults = (
  scope: ServerScope,
  query: string,
  filters: SearchFilters,
  enabled: boolean,
) => {
  const locale = useLocale();
  return useInfiniteQuery({
    queryKey: keys.search.results(scope, query, locale, filters),
    queryFn: ({ pageParam }) => searchRecipes({ scope, query, locale, filters, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) =>
      pages.length * SEARCH_PAGE_SIZE < last.total ? pages.length : undefined,
    enabled,
    retry: false,
  });
};

// C2 «Показати N рецептів»: how many the filters in the sheet would find.
export const useSearchCount = (
  scope: ServerScope,
  query: string,
  filters: SearchFilters,
  enabled: boolean,
) => {
  const locale = useLocale();
  return useQuery({
    queryKey: keys.search.count(scope, query, locale, filters),
    queryFn: async () => (await searchRecipes({ scope, query, locale, filters, page: 0 })).total,
    enabled,
    retry: false,
  });
};

// C1 «Введення»: recipe titles that contain what is typed (after the 300 ms pause).
export const useTitleSuggestions = (typed: string) => {
  const locale = useLocale();
  return useQuery({
    queryKey: keys.search.suggestions(typed, locale),
    queryFn: () => suggestRecipeTitles(typed, locale),
    enabled: typed.trim().length >= SUGGEST_MIN_LENGTH,
    retry: false,
    staleTime: 60_000,
  });
};

// B1 · «Що приготувати сьогодні»: the base recipes the cards are picked from. Needs the network;
// offline the screen picks from the recipes on the device. Kept for an hour: the picks hold for
// the day anyway.
const TODAY_STALE_MS = 60 * 60 * 1000;

export const useTodayPool = (without: readonly NegativeChip[], enabled: boolean) => {
  const locale = useLocale();
  return useQuery({
    queryKey: keys.search.today(locale, without),
    queryFn: () => listTodayPool(locale, without),
    enabled,
    retry: false,
    staleTime: TODAY_STALE_MS,
  });
};

// C5 · the base recipes that may fit «Не знаю, що хочу», with their covers. Needs the network;
// offline C5 matches over the recipes on the device alone.
export const useDiscoverCandidates = (query: DiscoverQuery, enabled: boolean) => {
  const locale = useLocale();
  return useQuery({
    queryKey: keys.search.discover(locale, query),
    queryFn: () => listDiscoverCandidates(query, locale),
    enabled,
    retry: false,
    // As long as the recipes it brings stay ready for D1 (`rememberPreloaded`).
    staleTime: PRELOAD_FRESH_MS,
  });
};
