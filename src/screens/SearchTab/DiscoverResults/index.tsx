import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { mainProcess } from '~/domain/cooking/process';
import {
  type DiscoverSort,
  matchRecipes,
  NO_LIMIT,
  type RecipeMatch,
  sortMatches,
} from '~/domain/discover/match';
import { negativeFromTastes } from '~/domain/discover/moods';
import { productName } from '~/domain/products/catalog';
import type { RecipeLocale } from '~/domain/recipe/types';
import { recipesInList } from '~/domain/subscription/limits';
import { useProductCatalogue } from '~/shared/api/queries/products';
import { useDeviceRecipes, useStarterRecipes } from '~/shared/api/queries/recipes';
import { useDiscoverCandidates } from '~/shared/api/queries/search';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useFilterLabel } from '~/shared/hooks/useFilterLabel';
import { track } from '~/shared/services/analytics';
import { cacheRecipeCovers } from '~/shared/services/recipeMedia';
import { addRecipe } from '~/shared/services/shopping';
import { discoverQuery, useDiscoverStore } from '~/shared/store/discover';
import { useNetworkStore } from '~/shared/store/network';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useShoppingListStore } from '~/shared/store/shoppingList';
import { useToastStore } from '~/shared/store/toast';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { DiscoverHeader } from '~/widgets/DiscoverHeader';

import { GenerateCard } from './sections/GenerateCard';
import { QueryPanel } from './sections/QueryPanel';
import { ResultCard } from './sections/ResultCard';
import { ServingsSheet } from './sheets/ServingsSheet';
import styles from './styles';

const SCREEN = 'C5';
// About one screen of rows.
const AHEAD_COVERS = 8;
// «×» leaves the whole flow: C5, the path's screen and the entry under them.
const FLOW_SCREENS = 3;

// C5 · Результати підбору (docs/06-interactions/C-search.md). The match runs on the device over
// the base's recipes that may fit (with their covers) and the device's own; offline over the
// device's alone.
export const DiscoverResultsScreen = () => {
  const { t, i18n } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const locale = i18n.language as RecipeLocale;
  const format = useCookingFormat();
  const device = useDeviceRecipes();
  const { find: findProduct } = useProductCatalogue();
  const { label: filterLabel } = useFilterLabel();
  const showToast = useToastStore(state => state.show);
  const tastes = usePreferencesStore(state => state.tastes);
  const store = useDiscoverStore();
  const { path, servings, sort, setSort, setServings } = store;
  const [isServingsOpen, setIsServingsOpen] = useState(false);

  const query = useMemo(() => discoverQuery(store, negativeFromTastes(tastes)), [store, tastes]);

  // The base's recipes, with their covers, while there is a network; offline only the device's.
  const isOnline = useNetworkStore(state => state.isOnline);
  const base = useDiscoverCandidates(query, isOnline);
  const starters = useStarterRecipes();
  const starterIds = useMemo(
    () => new Set((starters.data ?? []).map(recipe => recipe.id)),
    [starters.data],
  );
  const isLoading = device.isPending || (isOnline && base.isPending);

  const matches = useMemo<RecipeMatch[]>(() => {
    if (!device.data) return [];
    // The recipes shipped with the app have no covers: once the base has answered with recipes,
    // they step aside and only the device's own and saved ones join it.
    const hasBase = (base.data?.length ?? 0) > 0;
    const seen = new Set<string>();
    const recipes = [...(base.data ?? []), ...device.data].filter(recipe => {
      if (hasBase && starterIds.has(recipe.id)) return false;
      if (seen.has(recipe.id)) return false;
      seen.add(recipe.id);
      return true;
    });
    return sortMatches(matchRecipes(recipes, query, findProduct), sort);
  }, [device.data, base.data, starterIds, query, sort, findProduct]);

  // «Що є вдома: курка, рис» or «Чого хочеться: суп, швидке, до 30 хв».
  const summary =
    path === 'products'
      ? query.products
          .map(id => {
            const product = findProduct(id);
            return product ? productName(product, locale) : id;
          })
          .join(', ')
      : [
          ...query.dishTypes.map(dishType => t(`discover.mood.tags.${dishType}`)),
          ...query.moods.map(mood => t(`discover.mood.positive.${mood}`)),
          ...query.cuisines.map(value => filterLabel({ filter: 'cuisine', value })),
          ...query.difficulties.map(value => filterLabel({ filter: 'difficulty', value })),
          query.timeLimitMin === NO_LIMIT
            ? t('discover.time.atLeast', { minutes: NO_LIMIT })
            : t('discover.time.upTo', { minutes: query.timeLimitMin }),
        ].join(', ');

  // «назад», «Змінити» and «Послабити умови» lead to the path's screen, right under C5.
  const toPathScreen = () => {
    if (router.canGoBack()) router.back();
    else router.replace(path === 'mood' ? '/discover/mood' : '/discover/products');
  };

  const goBack = () => {
    track('nav_back_tapped', { screen: SCREEN, method: 'button' });
    toPathScreen();
  };

  const change = () => {
    track('discover_change_tapped', { path });
    toPathScreen();
  };

  const changeServings = (next: number) => {
    setServings(next);
    track('discover_servings_changed', { servings: useDiscoverStore.getState().servings });
  };

  const changeSort = (next: DiscoverSort) => {
    if (next === sort) return;
    setSort(next);
    track('discover_sort_changed', { sort: next });
  };

  // The choice stays; the next opening starts from the entry.
  const close = () => {
    track('discover_results_closed');
    if (router.canDismiss()) router.dismiss(FLOW_SCREENS);
    else router.replace('/');
  };

  const relax = () => {
    track('discover_relax_tapped');
    toPathScreen();
  };

  const generate = () => {
    track('recipe_generate_opened', { source: 'discover' });
    router.push({ pathname: '/generate', params: { from: 'discover' } });
  };

  const open = (match: RecipeMatch, position: number) => {
    track('discover_result_tapped', {
      recipe_id: match.recipe.id,
      position,
      missing_count: match.missing.length,
    });
    router.push({ pathname: '/recipe/[id]', params: { id: match.recipe.id } });
  };

  // «Додати в покупки»: only what is missing, for the servings of the chip.
  const addMissing = (recipeId: string) => {
    const match = matches.find(item => item.recipe.id === recipeId);
    if (!match) return;
    const skip = match.recipe.ingredients
      .filter(item => !match.missingIngredientIds.includes(item.id))
      .map(item => item.id);
    const added = addRecipe(match.recipe, servings, skip, Date.now());
    if (added.count === 0) return;
    track('shopping_items_added', {
      source: 'discover_missing',
      recipe_id: match.recipe.id,
      items_count: added.count,
    });
    showToast(t('recipe.shoppingAdded', { count: added.count }), {
      label: t('recipe.shoppingOpen'),
      onPress: () => router.navigate('/shopping'),
    });
  };

  // The covers of the first rows go to disk ahead: the recipe opens on D1 with its photo.
  const firstCovers = matches
    .slice(0, AHEAD_COVERS)
    .flatMap(match => (match.recipe.coverPhoto ? [match.recipe.coverPhoto] : []))
    .join('\n');
  useEffect(() => {
    if (firstCovers && isOnline) void cacheRecipeCovers(firstCovers.split('\n'));
  }, [firstCovers, isOnline]);

  // Recipes whose missing products are already in the shopping list.
  const shoppingItems = useShoppingListStore(state => state.items);
  const inShopping = useMemo(() => recipesInList(Object.values(shoppingItems)), [shoppingItems]);

  // The ticked cart: the list itself, where those products already are.
  const openShopping = () => router.navigate('/shopping');

  return (
    <Screen hasTopInset testID="screen-C5">
      <View style={styles.top}>
        <DiscoverHeader
          onBack={goBack}
          onClose={close}
          title={t('discover.results.title')}
          testID="discover-results"
        />
        <QueryPanel
          label={
            path === 'mood' ? t('discover.results.fromMood') : t('discover.results.fromProducts')
          }
          summary={summary}
          onChange={change}
        />
        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('discover.results.servings', { count: servings })}
            onPress={() => setIsServingsOpen(true)}
            style={({ pressed }) => [styles.servings, pressed && styles.pressed]}
            testID="discover-servings-chip"
          >
            <StyledText variant="caption" semibold>
              {t('discover.results.servings', { count: servings })}
            </StyledText>
            <Icon name="chevdown" size={theme.metrics.iconButtonXsGlyph} />
          </Pressable>
        </View>
        <SegmentedControl<DiscoverSort>
          tone="accent"
          options={[
            { value: 'match', label: t('discover.results.sortMatch') },
            { value: 'time', label: t('discover.results.sortTime') },
          ]}
          selectedValue={sort}
          onChange={changeSort}
          testID="discover-sort"
        />
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {isLoading ? (
          <View style={styles.loading} testID="discover-results-loading">
            <Skeleton height={theme.metrics.listItem} />
            <Skeleton height={theme.metrics.listItem} />
          </View>
        ) : matches.length === 0 ? (
          <View style={styles.empty}>
            <EmptyState
              icon="search"
              title={t('discover.results.emptyTitle')}
              message={t('discover.results.emptyText')}
              action={{ label: t('search.empty.generate'), onPress: generate }}
              secondaryAction={{ label: t('discover.results.relax'), onPress: relax }}
              testID="discover-results-empty"
            />
          </View>
        ) : (
          <>
            {matches.map((match, index) => (
              <ResultCard
                key={match.recipe.id}
                recipeId={match.recipe.id}
                title={match.recipe.title}
                meta={format.duration(match.totalSec)}
                process={mainProcess(match.recipe)}
                coverPhoto={match.recipe.coverPhoto}
                coverBlurhash={match.recipe.coverBlurhash}
                missing={match.missing.map(item => item.name)}
                hasDivider={index > 0}
                isInShopping={inShopping.has(match.recipe.id)}
                onOpenShopping={openShopping}
                onOpen={() => open(match, index)}
                onAddMissing={addMissing}
              />
            ))}
            <GenerateCard onPress={generate} />
          </>
        )}
      </ScrollView>
      <ServingsSheet
        isOpen={isServingsOpen}
        servings={servings}
        onChange={changeServings}
        onDismiss={() => setIsServingsOpen(false)}
      />
    </Screen>
  );
};
