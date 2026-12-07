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
  applyCategory,
  emptyFilters,
  type QuickCategory,
  removeFilter,
  type SearchFilters,
} from '~/domain/search/filters';
import { productSuggestions, searchOnDevice, SUGGEST_MIN_LENGTH } from '~/domain/search/match';
import { useProductCatalogue } from '~/shared/api/queries/products';
import { useBook } from '~/shared/api/queries/recipes';
import { useSearchResults, useTitleSuggestions } from '~/shared/api/queries/search';
import { getRecipe } from '~/shared/api/recipes';
import { hitFromRecipe, type SearchHit } from '~/shared/api/search';
import { useAuthGate } from '~/shared/hooks/useAuthGate';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useDebounced } from '~/shared/hooks/useDebounced';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { track } from '~/shared/services/analytics';
import { saveRecipe, unsaveRecipe } from '~/shared/services/book';
import { feedback } from '~/shared/services/haptics';
import { useAuthStore } from '~/shared/store/auth';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useSearchHistoryStore } from '~/shared/store/searchHistory';
import { Button } from '~/shared/ui/components/Button';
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
// network; «Моя книга» searches the device and works offline.
export const SearchScreen = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as RecipeLocale;
  const router = useRouter();
  const format = useCookingFormat();
  const runOnline = useOnlineAction();
  const requireAccount = useAuthGate();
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
  // The query sent; null is the start state. Empty is a quick category without words.
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [filters, setFilters] = useState<SearchFilters>(() => emptyFilters(fromTastes));
  const [scope, setScope] = useState<SearchScope>('all');
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  // `search_submitted` waits for the number of results; each send bumps `sent`.
  const pending = useRef<PendingSubmit | null>(null);
  const [sent, setSent] = useState(0);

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
        authorLabel: hit.authorId && hit.authorName ? hit.authorName : undefined,
        isSaved: ownById[hit.id] ? undefined : savedById[hit.id] !== undefined,
      })),
    [hits, format, t, ownById, savedById],
  );

  const chips = useMemo<ResultChip[]>(
    () => activeFilters(filters).map(filter => ({ filter, label: label(filter) })),
    [filters, label],
  );

  const countOnDevice = (next: SearchFilters): number =>
    bookRecipes
      ? searchOnDevice(bookRecipes, submitted ?? '', next, catalogue.find, locale).length
      : 0;

  // Field -----------------------------------------------------------------------------------------

  // Sends a query: results replace whatever was under the field. «Моя книга» needs no network.
  const send = (raw: string, nextFilters: SearchFilters = filters, isSubmit = true) => {
    const query = raw.trim();
    const run = () => {
      Keyboard.dismiss();
      setText(query);
      setSubmitted(query);
      setFilters(nextFilters);
      if (!isSubmit) return;
      useSearchHistoryStore.getState().add(query);
      pending.current = {
        query_length: query.length,
        scope,
        filters_count: activeCount(nextFilters),
      };
      setSent(count => count + 1);
    };
    if (scope === 'book') run();
    else runOnline('search', run);
  };

  const focus = () => {
    setIsFocused(true);
    track('search_focused');
  };

  const submit = () => {
    if (text.trim() === '') return;
    send(text);
  };

  const clearField = () => {
    setText('');
    inputRef.current?.focus();
    track('search_cleared');
  };

  const cancel = () => {
    Keyboard.dismiss();
    setText('');
    setSubmitted(null);
    setFilters(emptyFilters(fromTastes));
    track('search_cancelled');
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

  const openCategory = (category: QuickCategory) => {
    track('search_category_tapped', { category });
    send(text, applyCategory(filters, category), false);
  };

  const openDiscover = () => {
    track('discover_wizard_opened', { source: 'search' });
    router.push('/discover');
  };

  // Results ---------------------------------------------------------------------------------------

  const changeScope = (next: SearchScope) => {
    if (next === scope) return;
    const apply = () => {
      setScope(next);
      track('search_scope_changed', { scope: next });
    };
    if (next === 'friends') requireAccount('search_friends', apply);
    else apply();
  };

  const openFilters = () => {
    track('filters_opened', { active_count: activeCount(filters) });
    setIsSheetOpen(true);
  };

  const applyFilters = (next: SearchFilters) => {
    setFilters(next);
    setIsSheetOpen(false);
  };

  const removeChip = ({ filter }: ResultChip) => {
    setFilters(current => removeFilter(current, filter));
    track('filter_removed', { filter: filter.filter, value: filterValueCode(filter) });
  };

  const openResult = (item: ResultItem, position: number) => {
    track('search_result_tapped', {
      recipe_id: item.id,
      position,
      query_length: submitted?.length ?? 0,
    });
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
  const hasCancel = isFocused || submitted !== null || text !== '';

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
          {hasCancel && (
            <Button
              label={t('search.cancel')}
              variant="ghost"
              size="md"
              onPress={cancel}
              testID="search-cancel"
            />
          )}
        </View>
        {mode === 'results' ? (
          <SearchResults
            scope={scope}
            onScope={changeScope}
            activeCount={activeCount(filters)}
            onOpenFilters={openFilters}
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
          >
            {mode === 'suggestions' ? (
              <SearchSuggestions suggestions={suggestions} onPick={pickSuggestion} />
            ) : (
              <SearchStart
                recents={recents}
                onRecent={openRecent}
                onRemoveRecent={removeRecent}
                onClearRecents={clearRecents}
                onCategory={openCategory}
                onDiscover={openDiscover}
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
        onDismiss={() => setIsSheetOpen(false)}
      />
    </Screen>
  );
};
