import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { mainProcess } from '~/domain/cooking/process';
import {
  type DiscoverSort,
  matchRecipes,
  type RecipeMatch,
  sortMatches,
} from '~/domain/discover/match';
import { useProductCatalogue } from '~/shared/api/queries/products';
import { useDeviceRecipes } from '~/shared/api/queries/recipes';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { track } from '~/shared/services/analytics';
import { addRecipe } from '~/shared/services/shopping';
import { useDiscoverStore } from '~/shared/store/discover';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { Skeleton } from '~/shared/ui/components/Skeleton';
import { StyledText } from '~/shared/ui/components/StyledText';

import { ResultCard } from './sections/ResultCard';
import styles from './styles';

const SCREEN = 'C5';

// C5 · Результати підбору (docs/06-interactions/C-search.md). The match runs on the device over
// the recipes it holds, until the server search exists (plan 3.2, docs/owner-questions.md, Т58).
export const DiscoverResultsScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const format = useCookingFormat();
  const device = useDeviceRecipes();
  const { find: findProduct } = useProductCatalogue();
  const showToast = useToastStore(state => state.show);
  const { products, pantry, positive, negative, timeLimitMin, servings, sort, setSort, setStep } =
    useDiscoverStore();

  const matches = useMemo<RecipeMatch[]>(() => {
    if (!device.data) return [];
    const found = matchRecipes(
      device.data,
      { products, pantry, positive, negative: negative ?? [], timeLimitMin },
      findProduct,
    );
    return sortMatches(found, sort);
  }, [device.data, products, pantry, positive, negative, timeLimitMin, sort, findProduct]);

  const backToWizard = (step: 1 | 2) => {
    setStep(step);
    if (router.canGoBack()) router.back();
    else router.replace('/discover');
  };

  const goBack = () => {
    track('nav_back_tapped', { screen: SCREEN, method: 'button' });
    if (router.canGoBack()) router.back();
    else router.replace('/discover');
  };

  const changeSort = (next: DiscoverSort) => {
    if (next === sort) return;
    setSort(next);
    track('discover_sort_changed', { sort: next });
  };

  const editProducts = () => {
    track('discover_edit_tapped');
    backToWizard(1);
  };

  const relax = () => {
    track('discover_relax_tapped');
    backToWizard(2);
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

  // «Додати в покупки»: only what is missing, for the servings chosen in step 3.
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

  return (
    <Screen hasTopInset testID="screen-C5">
      <View style={styles.header}>
        <IconButton
          icon="back"
          accessibilityLabel={t('common.a11y.back')}
          onPress={goBack}
          testID="discover-results-back"
        />
        <Button
          label={t('discover.results.editProducts')}
          variant="ghost"
          size="md"
          onPress={editProducts}
          testID="discover-edit"
        />
      </View>
      <View style={styles.title}>
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('discover.results.title')}
        </StyledText>
      </View>
      <View style={styles.controls}>
        <SegmentedControl<DiscoverSort>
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
        {device.isPending ? (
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
              action={{ label: t('discover.results.relax'), onPress: relax }}
              secondaryAction={{ label: t('discover.results.generate'), onPress: generate }}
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
                missing={match.missing.map(item => item.name)}
                onOpen={() => open(match, index)}
                onAddMissing={addMissing}
              />
            ))}
            <View style={styles.generate}>
              <StyledText variant="meta" secondary>
                {t('discover.results.generateHint')}
              </StyledText>
              <Button
                label={t('discover.results.generate')}
                variant="secondary"
                icon="spark"
                onPress={generate}
                testID="discover-generate"
              />
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
};
