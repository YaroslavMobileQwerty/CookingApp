import { useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, ScrollView, type TextInput, View } from 'react-native';

import { chipCode, type NegativeChip, negativeFromTastes } from '~/domain/discover/moods';
import type { RecipeLocale } from '~/domain/recipe/types';
import {
  type ActiveFilter,
  activeCount,
  activeFilters,
  emptyFilters,
  removeFilter,
  type SearchFilters,
} from '~/domain/search/filters';
import { productSuggestions, searchOnDevice, SUGGEST_MIN_LENGTH } from '~/domain/search/match';
import { useProductCatalogue } from '~/shared/api/queries/products';
import { useBook } from '~/shared/api/queries/recipes';
import { useSearchResults, useTitleSuggestions } from '~/shared/api/queries/search';
import { getRecipe } from '~/shared/api/recipes';
import { hitFromRecipe, type SearchHit } from '~/shared/api/search';
import { FEATURES } from '~/shared/config/features';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useDebounced } from '~/shared/hooks/useDebounced';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { useRecipeMediaPreload } from '~/shared/hooks/useRecipeMediaPreload';
import { useRecipePreload } from '~/shared/hooks/useRecipePreload';
import { useTodayPicks } from '~/shared/hooks/useTodayPicks';
import { track } from '~/shared/services/analytics';
import { saveRecipe, unsaveRecipe } from '~/shared/services/book';
import { feedback } from '~/shared/services/haptics';
import { useAuthStore } from '~/shared/store/auth';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useSearchHistoryStore } from '~/shared/store/searchHistory';
import { Badge } from '~/shared/ui/components/Badge';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { OfflineBanner } from '~/widgets/OfflineBanner';

import { useFilterLabel } from './hooks/useFilterLabel';
import { SearchResults } from './sections/SearchResults';
import type {
  ResultChip,
  ResultItem,
  ResultsState,
  SearchScope,
} from './sections/SearchResults/types';
import { SearchStart } from './sections/SearchStart';
import { SearchSuggestions } from './sections/SearchSuggestions';
import type { Suggestion } from './sections/SearchSuggestions/types';
import { FiltersSheet } from './sheets/FiltersSheet';
import styles from './styles';

const SUGGEST_DELAY_MS = 300;

interface PendingSubmit {
  query_length: number;
  scope: SearchScope;
  filters_count: number;
}

// `value` of `filter_removed`: a code, never words a person typed.
const filterValueCode = ({ filter, value }: ActiveFilter): string =>
  filter === 'without' ? chipCode(value as NegativeChip) : value;

// C1 · Пошук (docs/06-interactions/C-search.md). «Усі» and «Друзі» ask the server and need the
// network; «Моя книга» searches the device and works offline. The place to search is chosen in C2
// with the filters. With no words, no filters and «Усі», the screen is in its start state.
export const SearchScreen = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as RecipeLocale;
  const router = useRouter();
  const format = useCookingFormat();
  const runOnline = useOnlineAction();
  const { guardBook } = useLimitGates();
  const labels = useFilterLabel();
  const { label } = labels;
  const tastes = usePreferencesStore(state => state.tastes);
  const myId = useAuthStore(state => state.user?.id);
  const recents = useSearchHistoryStore(state => state.queries);
  const savedById = useSavedRecipesStore(state => state.byId);
  const ownById = useOwnRecipesStore(state => state.byId);
  const book = useBook();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  // The A3 «без…» chips are on from the start and stay as they were when the screen opened.
  const [fromTastes] = useState(() => negativeFromTastes(tastes));
  const [text, setText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  // The query sent; null is the start state. Empty is a search by filters alone.
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [filters, setFilters] = useState<SearchFilters>(() => emptyFilters(fromTastes));
  const [scope, setScope] = useState<SearchScope>('all');
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  // `search_submitted` waits for the number of results; each send bumps `sent`.
  const pending = useRef<PendingSubmit | null>(null);
  const [sent, setSent] = useState(0);
  // C1 «Рецепти на цю пору дня» are picked for the moment the screen opened.
  const [openedAt] = useState(Date.now);

  const catalogue = useProductCatalogue();
  const typed = useDebounced(text.trim(), SUGGEST_DELAY_MS);
  const isSuggesting =
    isFocused && typed.length >= SUGGEST_MIN_LENGTH && typed === text.trim() && typed !== submitted;
  const titles = useTitleSuggestions(isSuggesting && scope !== 'book' ? typed : '');
  const suggestions = useMemo<Suggestion[]>(() => {
    if (!isSuggesting) return [];
    const seen = new Set<string>();
    const all: Suggestion[] = [
      ...(titles.data ?? []).map(item => ({ text: item, kind: 'recipe' as const })),
      ...productSuggestions(catalogue.products, typed, locale).map(item => ({
        text: item,
        kind: 'product' as const,
      })),
    ];
    return all.filter(item => {
      const key = item.text.toLocaleLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [isSuggesting, titles.data, typed, locale, catalogue.products]);

  // Results ---------------------------------------------------------------------------------------

  const isServer = scope !== 'book';
  const server = useSearchResults(
    scope === 'friends' ? 'friends' : 'all',
    submitted ?? '',
    filters,
    submitted !== null && isServer,
  );
  const bookRecipes = useMemo(
    () => (book.data ? [...book.data.own, ...book.data.saved].map(item => item.recipe) : undefined),
    [book.data],
  );
  const bookHits = useMemo<SearchHit[] | undefined>(() => {
    if (isServer || submitted === null || !bookRecipes) return undefined;
    return searchOnDevice(bookRecipes, submitted, filters, catalogue.find, locale).map(
      hitFromRecipe,
    );
  }, [isServer, submitted, bookRecipes, filters, locale, catalogue.find]);

  const hits = useMemo<SearchHit[]>(
    () => (isServer ? (server.data?.pages.flatMap(page => page.hits) ?? []) : (bookHits ?? [])),
    [isServer, server.data, bookHits],
  );
  const total = isServer ? server.data?.pages[0]?.total : bookHits?.length;
  const state: ResultsState = isServer
    ? server.isPending
      ? 'loading'
      : server.isError
        ? 'error'
        : hits.length === 0
          ? 'empty'
          : 'list'
    : bookHits === undefined
      ? 'loading'
      : hits.length === 0
        ? 'empty'
        : 'list';

  useEffect(() => {
    if (!pending.current || state === 'loading') return;
    track('search_submitted', { ...pending.current, results_count: total ?? 0 });
    pending.current = null;
  }, [sent, state, total]);

  const items = useMemo<ResultItem[]>(
    () =>
      hits.map(hit => ({
        id: hit.id,
        title: hit.title,
        meta: hit.totalSec === null ? '' : format.duration(hit.totalSec),
        parallel:
          hit.parallelTimers !== null && hit.parallelTimers > 1
            ? t('book.parallel', { count: hit.parallelTimers })
            : undefined,
        process: hit.process,
        coverPhoto: hit.coverPhoto,
        coverBlurhash: hit.coverBlurhash,
        // The author's name opens their profile, which waits for the community.
        authorLabel:
          FEATURES.community && hit.authorId && hit.authorName ? hit.authorName : undefined,
        isSaved: ownById[hit.id] ? undefined : savedById[hit.id] !== undefined,
      })),
    [hits, format, t, ownById, savedById],
  );

  const todayPicks = useTodayPicks(openedAt, submitted === null);
  // Covers are asked for as soon as a page of results or the picks are known, not when a card
  // scrolls into view: the card then arrives with its photo.
  useRecipeMediaPreload(hits.map(hit => hit.coverPhoto));
  // The same for the recipes themselves: a result opens at once, without a skeleton.
  useRecipePreload(hits.map(hit => hit.id));
  useRecipeMediaPreload(todayPicks.items.map(item => item.coverPhoto));
  const todayItems = useMemo<ResultItem[]>(
    () =>
      todayPicks.items.map(item => ({
        ...item,
        isSaved: ownById[item.id] ? undefined : savedById[item.id] !== undefined,
      })),
    [todayPicks.items, ownById, savedById],
  );

  const chips = useMemo<ResultChip[]>(
    () => [
      ...(scope === 'all'
        ? []
        : [{ kind: 'scope' as const, scope, label: t(`search.scope.${scope}`) }]),
      ...activeFilters(filters).map(filter => ({
        kind: 'filter' as const,
        filter,
        label: label(filter),
      })),
    ],
    [scope, filters, label, t],
  );

  const countOnDevice = (next: SearchFilters): number =>
    bookRecipes
      ? searchOnDevice(bookRecipes, submitted ?? '', next, catalogue.find, locale).length
      : 0;

  // Field -----------------------------------------------------------------------------------------

  // Sends a query: results replace whatever was under the field. «Моя книга» needs no network.
  const send = (
    raw: string,
    nextFilters: SearchFilters = filters,
    isSubmit = true,
    nextScope: SearchScope = scope,
  ) => {
    const query = raw.trim();
    const run = () => {
      Keyboard.dismiss();
      setText(query);
      setSubmitted(query);
      setFilters(nextFilters);
      setScope(nextScope);
      if (!isSubmit) return;
      useSearchHistoryStore.getState().add(query);
      pending.current = {
        query_length: query.length,
        scope: nextScope,
        filters_count: activeCount(nextFilters),
      };
      setSent(count => count + 1);
    };
    if (nextScope === 'book') run();
    else runOnline('search', run);
  };

  // Nothing narrows the search any more: no words, no filter, «Усі».
  const isBare = (query: string, nextFilters: SearchFilters, nextScope: SearchScope) =>
    query === '' && activeCount(nextFilters) === 0 && nextScope === 'all';

  const focus = () => {
    setIsFocused(true);
    track('search_focused');
  };

  const submit = () => {
    if (text.trim() === '') return;
    send(text);
  };

  // The words go; the results keep the filters, and with none left the start state is back.
  const clearField = () => {
    setText('');
    inputRef.current?.focus();
    track('search_cleared');
    if (submitted === null) return;
    setSubmitted(isBare('', filters, scope) ? null : '');
  };

  const pickSuggestion = (suggestion: Suggestion, position: number) => {
    track('search_suggestion_tapped', { position, kind: suggestion.kind });
    send(suggestion.text);
  };

  // Start state ------------------------------------------------------------------------------------

  const openRecent = (position: number) => {
    const query = recents[position];
    if (query === undefined) return;
    track('search_recent_tapped', { position });
    send(query);
  };

  const removeRecent = (position: number) => {
    useSearchHistoryStore.getState().remove(position);
    track('search_recent_removed', { position });
  };

  const clearRecents = () => {
    track('search_recents_cleared', { count: recents.length });
    useSearchHistoryStore.getState().clear();
  };

  const openDiscover = () => {
    track('discover_wizard_opened', { source: 'search' });
    router.push('/discover');
  };

  // Results ---------------------------------------------------------------------------------------

  const openFilters = () => {
    track('filters_opened', { active_count: activeCount(filters) });
    setIsSheetOpen(true);
  };

  // From the start state the filters alone are the search: the results show at once (C1 «Кнопка
  // фільтрів праворуч від поля»). The place to search changes here too.
  const applyFilters = (next: SearchFilters, nextScope: SearchScope) => {
    setIsSheetOpen(false);
    if (nextScope !== scope) track('search_scope_changed', { scope: nextScope });
    const query = submitted ?? '';
    if (isBare(query, next, nextScope)) {
      setSubmitted(null);
      setFilters(next);
      setScope(nextScope);
    } else if (submitted === null) send(text, next, false, nextScope);
    else {
      setFilters(next);
      setScope(nextScope);
    }
  };

  // C2 «Скинути»: as the screen was when opened — no words, «Усі», only the A3 «без…» chips.
  const startOver = () => {
    setIsSheetOpen(false);
    Keyboard.dismiss();
    setText('');
    setSubmitted(null);
    setFilters(emptyFilters(fromTastes));
    setScope('all');
  };

  // The last chip off with no words in the field: the start state is back.
  const removeChip = (chip: ResultChip) => {
    const nextFilters = chip.kind === 'filter' ? removeFilter(filters, chip.filter) : filters;
    const nextScope = chip.kind === 'scope' ? 'all' : scope;
    if (chip.kind === 'filter') {
      track('filter_removed', { filter: chip.filter.filter, value: filterValueCode(chip.filter) });
    } else track('search_scope_changed', { scope: nextScope });
    setFilters(nextFilters);
    setScope(nextScope);
    if (isBare(submitted ?? '', nextFilters, nextScope)) {
      setSubmitted(null);
      setText('');
    }
  };

  const openResult = (item: ResultItem, position: number) => {
    track('search_result_tapped', {
      recipe_id: item.id,
      position,
      query_length: submitted?.length ?? 0,
    });
    router.push({ pathname: '/recipe/[id]', params: { id: item.id } });
  };

  // C1 «Картка рецепта на цю пору дня»: D1.
  const openToday = (item: ResultItem, position: number) => {
    track('search_today_tapped', { recipe_id: item.id, position, meal: todayPicks.meal });
    router.push({ pathname: '/recipe/[id]', params: { id: item.id } });
  };

  const openAuthor = (item: ResultItem) => {
    const authorId = hits.find(hit => hit.id === item.id)?.authorId;
    if (!authorId) return;
    track('profile_opened', { target_user_id: authorId, source: 'search' });
    if (authorId === myId) router.navigate('/profile');
    else router.push({ pathname: '/user/[id]', params: { id: authorId } });
  };

  // README «Картка рецепта»: the bookmark fills at once; a saved recipe is kept on the device.
  const toggleSaved = (item: ResultItem) => {
    feedback('light');
    if (item.isSaved) {
      unsaveRecipe(item.id, Date.now());
      track('recipe_unsaved', { recipe_id: item.id, source: 'search' });
      return;
    }
    guardBook(() => {
      saveRecipe(item.id, Date.now());
      track('recipe_saved', { recipe_id: item.id, source: 'search' });
      void getRecipe(item.id, locale);
    });
  };

  const loadMore = () => {
    if (!isServer || !server.hasNextPage || server.isFetchingNextPage) return;
    track('search_results_paged', { page: (server.data?.pages.length ?? 0) + 1 });
    void server.fetchNextPage();
  };

  // C1 «Скинути фільтри» on an empty result: every filter off, the A3 ones too.
  const resetAll = () => {
    track('filters_reset', { source: 'search_empty' });
    setFilters(emptyFilters());
  };

  const generate = () => {
    track('recipe_generate_opened', { source: 'search_empty' });
    router.push({ pathname: '/generate', params: { from: 'search', query: submitted ?? '' } });
  };

  const mode =
    suggestions.length > 0
      ? 'suggestions'
      : submitted === null || (isFocused && text.trim() === '')
        ? 'start'
        : 'results';

  return (
    <Screen hasTopInset testID="screen-C1">
      <OfflineBanner screen="C1" onPress={() => router.navigate('/book')} onTrack={track} />
      <View style={styles.body}>
        <View style={styles.field}>
          <View style={styles.input}>
            <TextInputField
              ref={inputRef}
              icon="search"
              placeholder={t('search.placeholder')}
              value={text}
              onChangeText={setText}
              onFocus={focus}
              onBlur={() => setIsFocused(false)}
              onSubmitEditing={submit}
              returnKeyType="search"
              autoCorrect={false}
              testID="search-field"
            />
          </View>
          {text !== '' && (
            <IconButton
              icon="close"
              size="sm"
              accessibilityLabel={t('search.clearField')}
              onPress={clearField}
              testID="search-clear"
            />
          )}
          <View>
            <IconButton
              icon="filter"
              accessibilityLabel={
                chips.length > 0
                  ? t('search.filtersButtonCount', { count: chips.length })
                  : t('search.filtersButton')
              }
              onPress={openFilters}
              testID="search-filters"
            />
            {chips.length > 0 && (
              <View style={styles.badge} pointerEvents="none">
                <Badge count={chips.length} testID="search-filters-count" />
              </View>
            )}
          </View>
        </View>
        {mode === 'results' ? (
          <SearchResults
            chips={chips}
            onRemoveChip={removeChip}
            state={state}
            items={items}
            onOpen={openResult}
            onAuthor={openAuthor}
            onBookmark={toggleSaved}
            onEndReached={loadMore}
            isLoadingMore={server.isFetchingNextPage}
            onRetry={() => void server.refetch()}
            isRetrying={server.isRefetching}
            canReset={activeCount(filters) > 0}
            onReset={resetAll}
            onGenerate={generate}
          />
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            {mode === 'suggestions' ? (
              <SearchSuggestions suggestions={suggestions} onPick={pickSuggestion} />
            ) : (
              <SearchStart
                recents={recents}
                onRecent={openRecent}
                onRemoveRecent={removeRecent}
                onClearRecents={clearRecents}
                onDiscover={openDiscover}
                meal={todayPicks.meal}
                todayItems={todayItems}
                onTodayOpen={openToday}
                onTodayBookmark={toggleSaved}
              />
            )}
          </ScrollView>
        )}
      </View>
      <FiltersSheet
        isOpen={isSheetOpen}
        applied={filters}
        fromTastes={fromTastes}
        scope={scope}
        query={submitted ?? ''}
        countOnDevice={countOnDevice}
        labels={labels}
        onApply={applyFilters}
        onReset={startOver}
        onDismiss={() => setIsSheetOpen(false)}
      />
    </Screen>
  );
};
