import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { MAX_SERVINGS, MIN_SERVINGS } from '~/domain/recipe/scale';
import type { Recipe } from '~/domain/recipe/types';
import { itemsFromRecipe, normalizeName, previewAdd } from '~/domain/shopping/merge';
import type { IncomingItem } from '~/domain/shopping/types';
import { useBookRecipes, useDeviceRecipes } from '~/shared/api/queries/recipes';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { useOnlineAction } from '~/shared/hooks/useOnlineAction';
import { track } from '~/shared/services/analytics';
import { addItems, listItems } from '~/shared/services/shopping';
import { useDiscoverStore } from '~/shared/store/discover';
import { useRecentRecipesStore } from '~/shared/store/recentRecipes';
import { useShoppingListStore } from '~/shared/store/shoppingList';
import { Button } from '~/shared/ui/components/Button';
import { Checkbox } from '~/shared/ui/components/Checkbox';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { Stepper } from '~/shared/ui/components/Stepper';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import { ShoppingPreviewSheet } from './sheets/ShoppingPreviewSheet';
import type { PreviewItem } from './sheets/ShoppingPreviewSheet/types';
import styles from './styles';

const SCREEN = 'G2';

type Tab = 'book' | 'recent' | 'search';

// G2 · Додати рецепти (docs/06-interactions/G-shopping.md): pick recipes from the book, the
// recent ones or a search, set servings for each, check the preview, add.
export const ShoppingAddRecipesScreen = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { guardShopping } = useLimitGates();
  const format = useCookingFormat();
  const runOnline = useOnlineAction();
  const book = useBookRecipes();
  const device = useDeviceRecipes();
  const recentIds = useRecentRecipesStore(state => state.ids);
  // C3 «Завжди є вдома»: these start unticked in the preview.
  const pantry = useDiscoverStore(state => state.pantry);
  const [tab, setTab] = useState<Tab>('book');
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState<string | null>(null);
  // Chosen recipes and their servings, in the order they were chosen.
  const [chosen, setChosen] = useState<{ id: string; servings: number }[]>([]);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [skipped, setSkipped] = useState<string[]>([]);

  const known = useMemo(() => {
    const map = new Map<string, Recipe>();
    device.data?.forEach(recipe => map.set(recipe.id, recipe));
    book.data?.forEach(recipe => map.set(recipe.id, recipe));
    return map;
  }, [device.data, book.data]);

  // Search needs the network (C1). Until C1 has its server search, this one looks through the
  // recipes on the device (plan 3.1).
  const found = useMemo(() => {
    if (searched === null) return [];
    const needle = normalizeName(searched);
    return [...known.values()].filter(recipe => normalizeName(recipe.title).includes(needle));
  }, [known, searched]);

  const shown: Recipe[] =
    tab === 'book'
      ? (book.data ?? [])
      : tab === 'recent'
        ? recentIds.flatMap(id => {
            const recipe = known.get(id);
            return recipe ? [recipe] : [];
          })
        : found;

  const goBack = () => {
    track('nav_back_tapped', { screen: SCREEN, method: 'button' });
    if (router.canGoBack()) router.back();
    else router.replace('/shopping');
  };

  const changeTab = (next: Tab) => {
    if (next === tab) return;
    setTab(next);
    track('shopping_recipes_tab_changed', { tab: next });
  };

  const submitSearch = () => {
    const text = query.trim();
    if (!text) return;
    runOnline('search', () => {
      const needle = normalizeName(text);
      const results = [...known.values()].filter(recipe =>
        normalizeName(recipe.title).includes(needle),
      );
      setSearched(text);
      track('search_submitted', {
        query_length: text.length,
        scope: 'all',
        filters_count: 0,
        results_count: results.length,
      });
    });
  };

  const toggleRecipe = (recipe: Recipe, isSelected: boolean) => {
    setChosen(current =>
      isSelected
        ? [...current, { id: recipe.id, servings: recipe.servings }]
        : current.filter(item => item.id !== recipe.id),
    );
    track('shopping_recipe_toggled', { recipe_id: recipe.id, selected: isSelected });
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

  const emptyMessage =
    tab === 'book'
      ? t('shopping.add.emptyBook')
      : tab === 'recent'
        ? t('shopping.add.emptyRecent')
        : searched === null
          ? t('shopping.add.searchHint')
          : t('shopping.add.emptySearch');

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
          testID="shopping-add-tabs"
        />
        {tab === 'search' && (
          <TextInputField
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={submitSearch}
            placeholder={t('shopping.add.searchPlaceholder')}
            icon="search"
            returnKeyType="search"
            testID="shopping-add-search"
          />
        )}
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {shown.length === 0 && (
          <View style={styles.message}>
            <StyledText variant="body" secondary testID="shopping-add-empty">
              {emptyMessage}
            </StyledText>
          </View>
        )}
        {shown.map(recipe => {
          const pick = chosen.find(item => item.id === recipe.id);
          return (
            <View key={recipe.id} style={styles.row}>
              <Checkbox
                label={recipe.title}
                isChecked={!!pick}
                onToggle={isSelected => toggleRecipe(recipe, isSelected)}
                testID={`shopping-add-recipe-${recipe.id}`}
              />
              {pick && (
                <View style={styles.servings}>
                  <Stepper
                    value={String(pick.servings)}
                    caption={t('cooking.prep.servings', { count: pick.servings })}
                    onDecrease={() => changeServings(recipe.id, -1)}
                    onIncrease={() => changeServings(recipe.id, 1)}
                    canDecrease={pick.servings > MIN_SERVINGS}
                    canIncrease={pick.servings < MAX_SERVINGS}
                    testID={`shopping-add-servings-${recipe.id}`}
                  />
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
      <View style={styles.footer}>
        <Button
          label={t('shopping.add.preview', { count: chosen.length })}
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
