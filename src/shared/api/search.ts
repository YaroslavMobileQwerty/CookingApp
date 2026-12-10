import { parallelTimers, plan } from '~/domain/cooking/planner';
import { mainProcess, PROCESS_GROUPS, type ProcessGroup } from '~/domain/cooking/process';
import type { NegativeChip } from '~/domain/discover/moods';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';
import { emptyFilters, type SearchFilters, toServerFilters } from '~/domain/search/filters';
import { searchOnDevice } from '~/domain/search/match';
import { getConfig } from '~/shared/config/environment';

import { getSupabase } from './client';
import { findProduct, listProducts } from './products';
import { coverOf } from './recipeRows';
import { listDeviceRecipes } from './recipes';

// C1 · «Усі» on the server (`search_recipes`, plan 4.2): public approved recipes and the base, in
// the reader's language. Without a project (the development build with mocks) the same search runs
// over the public recipes on the device.

export const SEARCH_PAGE_SIZE = 20;

export type SearchFailure = 'offline' | 'failed';

export class SearchError extends Error {
  readonly code: SearchFailure;

  constructor(code: SearchFailure) {
    super(`Search failed: ${code}`);
    this.name = 'SearchError';
    this.code = code;
  }
}

// One card of the results.
export interface SearchHit {
  id: string;
  title: string;
  totalSec: number | null;
  parallelTimers: number | null;
  process: ProcessGroup;
  // The cover's path in storage or on the device; none without a photo.
  coverPhoto?: string;
  coverBlurhash?: string;
  // None for a base recipe.
  authorId?: string;
  authorName?: string;
}

export interface SearchPage {
  hits: SearchHit[];
  total: number;
}

// «Усі» on the server; «Друзі» the same search over the public recipes of my friends.
// «Моя книга» never comes here: it searches the device.
export type ServerScope = 'all' | 'friends';
export type SearchScope = ServerScope | 'book';

export interface SearchRequest {
  scope: ServerScope;
  query: string;
  locale: RecipeLocale;
  filters: SearchFilters;
  page: number;
}

const isMock = (): boolean => !getSupabase() && getConfig().appEnv === 'development';

const failureFrom = (error: { message?: string }): SearchError =>
  /fetch|network/i.test(error.message ?? '')
    ? new SearchError('offline')
    : new SearchError('failed');

const isProcess = (value: string | null): value is ProcessGroup =>
  value !== null && (PROCESS_GROUPS as readonly string[]).includes(value);

// Only the photo's path and blurhash: the card shows no credit (the recipe screen does).
export const withCover = (
  cover: Parameters<typeof coverOf>[0],
): Pick<SearchHit, 'coverPhoto' | 'coverBlurhash'> => {
  const { coverPhoto, coverBlurhash } = coverOf(cover);
  return coverPhoto ? { coverPhoto, ...(coverBlurhash ? { coverBlurhash } : {}) } : {};
};

export const hitFromRecipe = (recipe: Recipe): SearchHit => {
  const schedule = plan([recipe]);
  return {
    id: recipe.id,
    title: recipe.title,
    totalSec: schedule.totalSec,
    parallelTimers: parallelTimers([recipe], schedule),
    process: mainProcess(recipe),
    ...(recipe.coverPhoto ? { coverPhoto: recipe.coverPhoto } : {}),
    ...(recipe.coverBlurhash ? { coverBlurhash: recipe.coverBlurhash } : {}),
  };
};

const searchMock = async ({ query, locale, filters, page }: SearchRequest): Promise<SearchPage> => {
  const recipes = (await listDeviceRecipes(locale)).filter(item => item.visibility === 'public');
  const found = searchOnDevice(recipes, query, filters, findProduct, locale);
  const start = page * SEARCH_PAGE_SIZE;
  return {
    hits: found.slice(start, start + SEARCH_PAGE_SIZE).map(hitFromRecipe),
    total: found.length,
  };
};

export const searchRecipes = async (request: SearchRequest): Promise<SearchPage> => {
  if (isMock()) {
    // The recipes of the build have no authors, so nobody's friend wrote them.
    return request.scope === 'friends' ? { hits: [], total: 0 } : searchMock(request);
  }
  const supabase = getSupabase();
  if (!supabase) throw new SearchError('failed');
  const { data, error } = await supabase.rpc('search_recipes', {
    search_query: request.query.trim(),
    reader_locale: request.locale,
    filters: {
      ...toServerFilters(request.filters, listProducts()),
      ...(request.scope === 'friends' ? { friendsOnly: true } : {}),
    },
    page_index: request.page,
  });
  if (error) throw failureFrom(error);
  const rows = data ?? [];
  return {
    hits: rows.map(row => ({
      id: row.id,
      title: row.title,
      totalSec: row.total_sec,
      parallelTimers: row.parallel_timers,
      process: isProcess(row.main_process) ? row.main_process : 'other',
      ...withCover(row.cover_photo),
      authorId: row.author_id ?? undefined,
      authorName: row.author_name ?? undefined,
    })),
    total: rows[0]?.total_count ?? 0,
  };
};

// C1 «Введення»: recipe titles from the server; product names come from the device catalogue.
export const suggestRecipeTitles = async (
  typed: string,
  locale: RecipeLocale,
): Promise<string[]> => {
  if (isMock()) {
    const recipes = await listDeviceRecipes(locale);
    const needle = typed.trim().toLocaleLowerCase();
    return recipes
      .map(item => item.title)
      .filter(title => needle.length >= 2 && title.toLocaleLowerCase().includes(needle))
      .slice(0, 5);
  }
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('suggest_recipe_titles', {
    typed,
    reader_locale: locale,
  });
  if (error) throw failureFrom(error);
  return (data ?? []).map(row => row.title);
};

// B1 · «Що приготувати сьогодні»: the recipes the three cards are picked from
// (`domain/discover/today.ts`), with the cuisine and the tags the rule reads. Only those that pass
// the A3 restrictions come here.
export interface TodayHit extends SearchHit {
  cuisine?: string;
  tags: string[];
}

export const todayHitFromRecipe = (recipe: Recipe): TodayHit => ({
  ...hitFromRecipe(recipe),
  tags: recipe.tags,
  ...(recipe.cuisine ? { cuisine: recipe.cuisine } : {}),
});

// The pool from the recipes on the device: offline, and in the build without a project.
export const todayPoolOnDevice = (
  recipes: readonly Recipe[],
  without: readonly NegativeChip[],
  locale: RecipeLocale,
): TodayHit[] =>
  searchOnDevice(recipes, '', emptyFilters(without), findProduct, locale).map(todayHitFromRecipe);

// The base recipes on the server (`today_suggestion_pool`), in the reader's language.
export const listTodayPool = async (
  locale: RecipeLocale,
  without: readonly NegativeChip[],
): Promise<TodayHit[]> => {
  if (isMock()) {
    const recipes = (await listDeviceRecipes(locale)).filter(item => item.visibility === 'public');
    return todayPoolOnDevice(recipes, without, locale);
  }
  const supabase = getSupabase();
  if (!supabase) throw new SearchError('failed');
  const { data, error } = await supabase.rpc('today_suggestion_pool', {
    reader_locale: locale,
    filters: { ...toServerFilters(emptyFilters(without), listProducts()) },
  });
  if (error) throw failureFrom(error);
  return (data ?? []).map(row => ({
    id: row.id,
    title: row.title,
    totalSec: row.total_sec,
    parallelTimers: row.parallel_timers,
    process: isProcess(row.main_process) ? row.main_process : 'other',
    ...withCover(row.cover_photo),
    tags: row.tags ?? [],
    ...(row.cuisine ? { cuisine: row.cuisine } : {}),
  }));
};
