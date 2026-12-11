import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { cardPhoto, latestCookedPhotos } from '~/domain/book/history';
import { plan } from '~/domain/cooking/planner';
import { mainProcess, type ProcessGroup } from '~/domain/cooking/process';
import { MAX_SERVINGS, MIN_SERVINGS } from '~/domain/recipe/scale';
import type { Recipe } from '~/domain/recipe/types';
import { emptyFilters } from '~/domain/search/filters';
import { itemsFromRecipe, previewAdd } from '~/domain/shopping/merge';
import type { IncomingItem } from '~/domain/shopping/types';
import { useBookRecipes, useDeviceRecipes, useLoadRecipe } from '~/shared/api/queries/recipes';
import { useSearchResults } from '~/shared/api/queries/search';
import type { SearchHit } from '~/shared/api/search';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { track } from '~/shared/services/analytics';
import { addItems, listItems } from '~/shared/services/shopping';
import { useDiscoverStore } from '~/shared/store/discover';
import { useHistoryStore } from '~/shared/store/history';
import { useNetworkStore } from '~/shared/store/network';
import { useRecentRecipesStore } from '~/shared/store/recentRecipes';
import { useShoppingListStore } from '~/shared/store/shoppingList';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { ErrorState } from '~/shared/ui/components/ErrorState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { tabFromEnd, tabFromStart } from '~/shared/ui/motion';

import { RecipePickCard } from './sections/RecipePickCard';
import { ShoppingPreviewSheet } from './sheets/ShoppingPreviewSheet';
import type { PreviewItem } from './sheets/ShoppingPreviewSheet/types';
import styles from './styles';

const SCREEN = 'G2';
const NO_FILTERS = emptyFilters();
// Ask for the next twenty results while half a screen of cards is still below.
const NEXT_PAGE_THRESHOLD = 0.5;
const LOADING_CARDS = [0, 1];

type Tab = 'book' | 'recent' | 'search';
const TABS: readonly Tab[] = ['book', 'recent', 'search'];

// One card of any tab, display-ready.
interface CardItem {
  id: string;
  title: string;
  meta?: string;
  process: ProcessGroup;
  coverPhoto?: string;
  coverBlurhash?: string;
}

// G2 · Додати рецепти (docs/06-interactions/G-shopping.md, variant Б1 of 10.12.2026): pick recipes
// from the book, the recent ones or the search over all recipes, set servings for each, check the
// preview, add. With an empty book the screen opens on «Пошук».
export const ShoppingAddRecipesScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const { guardShopping } = useLimitGates();
  const format = useCookingFormat();
  const runOnline = useOnlineAction();
  const book = useBookRecipes();
  const device = useDeviceRecipes();
  const loadRecipe = useLoadRecipe();
  const isOnline = useNetworkStore(state => state.isOnline);
  const showToast = useToastStore(state => state.show);
  const recentIds = useRecentRecipesStore(state => state.ids);
  const history = useHistoryStore(state => state.entries);
  // My recipe without a cover shows my newest photo of it from F7, as in H1.
  const cookedPhotos = useMemo(() => latestCookedPhotos(history), [history]);
  // C3 «Завжди є вдома»: these start unticked in the preview.
  const pantry = useDiscoverStore(state => state.pantry);
  // The tab the user pressed; until then «Моя книга», or «Пошук» when the book is empty.
  const [pressedTab, setPressedTab] = useState<Tab | null>(null);
  const tab: Tab = pressedTab ?? (book.data?.length === 0 ? 'search' : 'book');
  // Which side the new tab's content comes from; none before the first change.
  const [enterFrom, setEnterFrom] = useState<'start' | 'end' | null>(null);
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState<string | null>(null);
  // Each «Пошук» press, so the same query pressed again is reported again.
  const [submits, setSubmits] = useState(0);
  const reported = useRef(0);
  // Chosen recipes and their servings, in the order they were chosen.
  const [chosen, setChosen] = useState<{ id: string; servings: number }[]>([]);
  // Recipes found in the search, loaded when they were chosen.
  const [picked, setPicked] = useState<Record<string, Recipe>>({});
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [skipped, setSkipped] = useState<string[]>([]);

  const results = useSearchResults(
    'all',
    searched ?? '',
    NO_FILTERS,
    tab === 'search' && searched !== null && isOnline,
  );
  const hits = useMemo(
    () => (results.data?.pages ?? []).flatMap(page => page.hits),
    [results.data],
  );

  const known = useMemo(() => {
    const map = new Map<string, Recipe>();
    device.data?.forEach(recipe => map.set(recipe.id, recipe));
    book.data?.forEach(recipe => map.set(recipe.id, recipe));
    Object.values(picked).forEach(recipe => map.set(recipe.id, recipe));
    return map;
  }, [device.data, book.data, picked]);

  // G2 · «Пошук»: reported once the results of the pressed query are in.
  useEffect(() => {
    if (submits === reported.current || searched === null || !results.isSuccess) return;
    reported.current = submits;
    track('search_submitted', {
      query_length: searched.length,
      scope: 'all',
      filters_count: 0,
      results_count: results.data.pages[0]?.total ?? 0,
    });
  }, [submits, searched, results.isSuccess, results.data]);

  const items = useMemo<CardItem[]>(() => {
    const fromRecipe = (recipe: Recipe): CardItem => {
      const coverPhoto = cardPhoto(recipe, cookedPhotos);
      return {
        id: recipe.id,
        title: recipe.title,
        meta: format.duration(plan([recipe]).totalSec),
        process: mainProcess(recipe),
        ...(coverPhoto ? { coverPhoto } : {}),
        ...(recipe.coverBlurhash ? { coverBlurhash: recipe.coverBlurhash } : {}),
      };
    };
    const fromHit = (hit: SearchHit): CardItem => ({
      id: hit.id,
      title: hit.title,
      ...(hit.totalSec !== null ? { meta: format.duration(hit.totalSec) } : {}),
      process: hit.process,
      ...(hit.coverPhoto ? { coverPhoto: hit.coverPhoto } : {}),
      ...(hit.coverBlurhash ? { coverBlurhash: hit.coverBlurhash } : {}),
    });
    if (tab === 'book') return (book.data ?? []).map(fromRecipe);
    if (tab === 'recent') {
      return recentIds.flatMap(id => {
        const recipe = known.get(id);
        return recipe ? [fromRecipe(recipe)] : [];
      });
    }
    return hits.map(fromHit);
  }, [tab, book.data, recentIds, known, hits, format, cookedPhotos]);

  const goBack = () => {
    track('nav_back_tapped', { screen: SCREEN, method: 'button' });
    if (router.canGoBack()) router.back();
    else router.replace('/shopping');
  };

  const changeTab = (next: Tab) => {
    if (next === tab) return;
    setEnterFrom(TABS.indexOf(next) > TABS.indexOf(tab) ? 'end' : 'start');
    setPressedTab(next);
    track('shopping_recipes_tab_changed', { tab: next });
  };

  const submitSearch = () => {
    const text = query.trim();
    if (!text) return;
    runOnline('search', () => {
      setSearched(text);
      setSubmits(count => count + 1);
    });
  };

  const choose = (recipe: Recipe) => {
    setChosen(current =>
      current.some(item => item.id === recipe.id)
        ? current
        : [...current, { id: recipe.id, servings: recipe.servings }],
    );
    track('shopping_recipe_toggled', { recipe_id: recipe.id, selected: true });
  };

  // A recipe found in the search joins once it is loaded; a failed load says so.
  const toggleRecipe = (id: string) => {
    if (chosen.some(item => item.id === id)) {
      setChosen(current => current.filter(item => item.id !== id));
      track('shopping_recipe_toggled', { recipe_id: id, selected: false });
      return;
    }
    const recipe = known.get(id);
    if (recipe) {
      choose(recipe);
      return;
    }
    const fail = () => showToast(t('shopping.add.loadFailed'));
    loadRecipe.mutate(id, {
      onSuccess: loaded => {
        if (!loaded) {
          fail();
          return;
        }
        setPicked(current => ({ ...current, [loaded.id]: loaded }));
        choose(loaded);
      },
      onError: fail,
    });
  };

  // G2 · the title of a card opens the recipe to look at it.
  const openRecipe = (id: string) => {
    track('shopping_add_recipe_opened', { recipe_id: id });
    router.push({ pathname: '/recipe/[id]', params: { id } });
  };

  const openBook = () => {
    track('shopping_add_book_opened');
    router.navigate('/book');
  };

  const changeServings = (id: string, delta: number) =>
    setChosen(current =>
      current.map(item =>
        item.id === id
          ? {
              ...item,
              servings: Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, item.servings + delta)),
            }
          : item,
      ),
    );

  const incoming: IncomingItem[] = chosen.flatMap(item => {
    const recipe = known.get(item.id);
    return recipe ? itemsFromRecipe(recipe, item.servings) : [];
  });
  const preview = isPreviewOpen ? previewAdd(listItems(), incoming) : [];

  const quantityOf = (total: { amount: number | null; unit: IncomingItem['unit'] }) =>
    total.amount === null && total.unit !== 'toTaste' ? undefined : format.quantity(total);

  const previewItems: PreviewItem[] = preview.map(row => {
    const quantity = quantityOf(row.total);
    const titles = [
      ...new Set(row.incoming.flatMap(entry => (entry.source ? [entry.source.title] : []))),
    ];
    const detail = row.existing
      ? quantity && t('shopping.add.inList', { quantity })
      : titles.length > 1 && quantity
        ? t('shopping.add.together', { titles: titles.join(', '), quantity })
        : undefined;
    return {
      key: row.key,
      label: quantity ? t('shopping.itemLabel', { name: row.name, quantity }) : row.name,
      ...(detail ? { detail } : {}),
      isSelected: !skipped.includes(row.key),
    };
  });

  const isPantry = (key: string) => pantry.some(id => key === `p:${id}`);

  const openPreview = () => {
    setSkipped(
      previewAdd(listItems(), incoming)
        .map(row => row.key)
        .filter(isPantry),
    );
    setIsPreviewOpen(true);
    track('shopping_preview_opened', { recipes_count: chosen.length });
  };

  const togglePreview = (key: string, isSelected: boolean) => {
    setSkipped(current => (isSelected ? current.filter(item => item !== key) : [...current, key]));
    track('shopping_preview_item_toggled', { selected: isSelected, is_pantry: isPantry(key) });
  };

  // J1 · «Список покупок»: products of a second recipe open J1 without a subscription.
  const submit = () =>
    guardShopping(
      chosen.map(item => item.id),
      submitNow,
    );

  const submitNow = () => {
    const kept = preview.filter(row => !skipped.includes(row.key));
    const result = addItems(
      kept.flatMap(row => row.incoming),
      Date.now(),
    );
    useShoppingListStore.getState().setHighlighted([...result.addedIds, ...result.mergedIds]);
    track('shopping_items_added', {
      source: 'add_recipes',
      recipes_count: chosen.length,
      items_count: kept.length,
      merged_count: kept.filter(row => row.existing).length,
      pantry_skipped: preview.filter(row => skipped.includes(row.key) && isPantry(row.key)).length,
    });
    setIsPreviewOpen(false);
    if (router.canGoBack()) router.back();
    else router.replace('/shopping');
  };

  const loadMore = () => {
    if (tab !== 'search' || !results.hasNextPage || results.isFetchingNextPage) return;
    void results.fetchNextPage();
  };

  const renderEmpty = () => {
    if (tab === 'book') {
      if (book.data === undefined) return null;
      return (
        <EmptyState
          icon="book"
          title={t('shopping.add.emptyBook.title')}
          message={t('shopping.add.emptyBook.message')}
          action={{ label: t('shopping.add.emptyBook.action'), onPress: openBook }}
          testID="shopping-add-empty-book"
        />
      );
    }
    if (tab === 'recent') {
      return (
        <EmptyState
          icon="clock"
          title={t('shopping.add.emptyRecent.title')}
          message={t('shopping.add.emptyRecent.message')}
          testID="shopping-add-empty-recent"
        />
      );
    }
    if (searched === null) {
      return (
        <EmptyState
          icon="search"
          title={t('shopping.add.searchStart.title')}
          message={t('shopping.add.searchStart.message')}
          testID="shopping-add-search-start"
        />
      );
    }
    if (!isOnline || results.isError) {
      return (
        <ErrorState
          icon="search"
          title={t('search.error.title')}
          message={t('search.error.message')}
          onRetry={() => void results.refetch()}
          isRetrying={results.isFetching}
          testID="shopping-add-search-error"
        />
      );
    }
    if (results.isPending) {
      return (
        <View style={styles.loading} testID="shopping-add-search-loading">
          {LOADING_CARDS.map(key => (
            <Skeleton key={key} height={theme.metrics.recipePickPhoto} />
          ))}
        </View>
      );
    }
    return (
      <EmptyState
        icon="search"
        title={t('shopping.add.emptySearch.title')}
        message={t('shopping.add.emptySearch.message')}
        testID="shopping-add-empty-search"
      />
    );
  };

  return (
    <Screen hasTopInset testID="screen-G2">
      <View style={styles.header}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={goBack}
          testID="shopping-add-back"
        />
        <View style={styles.title}>
          <StyledText variant="titleMd" accessibilityRole="header" numberOfLines={1}>
            {t('shopping.add.title')}
          </StyledText>
        </View>
      </View>
      <View style={styles.controls}>
        <SegmentedControl
          options={[
            { value: 'book', label: t('shopping.add.tabs.book') },
            { value: 'recent', label: t('shopping.add.tabs.recent') },
            { value: 'search', label: t('shopping.add.tabs.search') },
          ]}
          selectedValue={tab}
          onChange={changeTab}
          tone="accent"
          testID="shopping-add-tabs"
        />
      </View>
      <Animated.View
        key={tab}
        entering={
          enterFrom === 'end' ? tabFromEnd : enterFrom === 'start' ? tabFromStart : undefined
        }
        style={styles.pane}
      >
        {tab === 'search' && (
          <View style={styles.search}>
            <TextInputField
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={submitSearch}
              placeholder={t('shopping.add.searchPlaceholder')}
              icon="search"
              returnKeyType="search"
              testID="shopping-add-search"
            />
          </View>
        )}
        {items.length === 0 ? (
          <View style={styles.state}>{renderEmpty()}</View>
        ) : (
          <FlatList
            style={styles.list}
            contentContainerStyle={styles.content}
            data={items}
            keyExtractor={item => item.id}
            extraData={chosen}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            onEndReached={loadMore}
            onEndReachedThreshold={NEXT_PAGE_THRESHOLD}
            ItemSeparatorComponent={Separator}
            renderItem={({ item }) => {
              const pick = chosen.find(each => each.id === item.id);
              return (
                <RecipePickCard
                  id={item.id}
                  title={item.title}
                  meta={item.meta}
                  process={item.process}
                  coverPhoto={item.coverPhoto}
                  coverBlurhash={item.coverBlurhash}
                  servings={
                    pick && {
                      value: pick.servings,
                      caption: t('cooking.prep.servings', { count: pick.servings }),
                      canDecrease: pick.servings > MIN_SERVINGS,
                      canIncrease: pick.servings < MAX_SERVINGS,
                      onDecrease: () => changeServings(item.id, -1),
                      onIncrease: () => changeServings(item.id, 1),
                    }
                  }
                  onToggle={() => toggleRecipe(item.id)}
                  onOpen={() => openRecipe(item.id)}
                />
              );
            }}
          />
        )}
      </Animated.View>
      <View style={styles.footer}>
        <Button
          label={
            chosen.length > 0
              ? t('shopping.add.submitRecipes', { count: chosen.length })
              : t('shopping.add.choose')
          }
          onPress={openPreview}
          isDisabled={chosen.length === 0}
          testID="shopping-add-preview"
        />
      </View>
      <ShoppingPreviewSheet
        isOpen={isPreviewOpen}
        items={previewItems}
        onToggle={togglePreview}
        onSubmit={submit}
        onDismiss={() => setIsPreviewOpen(false)}
      />
    </Screen>
  );
};

const Separator = () => <View style={styles.separator} />;
