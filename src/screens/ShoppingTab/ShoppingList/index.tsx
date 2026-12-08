import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { matchesQuery, recipeItem } from '~/domain/book/list';
import { productName } from '~/domain/products/catalog';
import type { Recipe, RecipeLocale } from '~/domain/recipe/types';
import { findProductByName, matchProducts, matchRange } from '~/domain/search/match';
import { type DepartmentId } from '~/domain/shopping/departments';
import { groupItems, type ShoppingSection, type ShoppingSort } from '~/domain/shopping/group';
import { shoppingListText } from '~/domain/shopping/share';
import type { ShoppingItem } from '~/domain/shopping/types';
import { parseAmount } from '~/domain/units/parse';
import type { Unit } from '~/domain/units/types';
import { useProductCatalogue } from '~/shared/api/queries/products';
import { useBookRecipes, useDeviceRecipes } from '~/shared/api/queries/recipes';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { useLimitGates } from '~/shared/hooks/useLimitGates';
import { track } from '~/shared/services/analytics';
import { feedback } from '~/shared/services/haptics';
import { shareShoppingList } from '~/shared/services/share';
import {
  addItems,
  addRecipe,
  clearAll,
  clearBought,
  deleteItems,
  editItem,
  type ItemEdit,
  receiveShopping,
  restoreItems,
  setChecked,
} from '~/shared/services/shopping';
import { selectActiveSession, useCookingSessionStore } from '~/shared/store/cookingSession';
import { useShoppingListStore } from '~/shared/store/shoppingList';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { ListItem } from '~/shared/ui/components/ListItem';
import { RingProgress } from '~/shared/ui/components/RingProgress';
import { Screen } from '~/shared/ui/components/Screen';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Icon } from '~/shared/ui/icons/Icon';
import { ConfirmSheet } from '~/widgets/ConfirmSheet';
import { MenuSheet } from '~/widgets/MenuSheet';
import { SwipeToDelete } from '~/widgets/SwipeToDelete';
import { UnitSheet } from '~/widgets/UnitSheet';

import { AddDock } from './sections/AddDock';
import type { AddMode } from './sections/AddDock/types';
import { ProductHits } from './sections/ProductHits';
import type { ProductHit } from './sections/ProductHits/types';
import { ShoppingRow } from './sections/ShoppingRow';
import { DepartmentSheet } from './sheets/DepartmentSheet';
import { ShoppingItemSheet } from './sheets/ShoppingItemSheet';
import styles from './styles';

export const SHOPPING_MENU_SHEET = 'sheet_shopping_menu';
export const SHOPPING_SOURCES_SHEET = 'sheet_shopping_sources';
export const SHOPPING_CLEAR_BOUGHT_SHEET = 'sheet_shopping_clear_bought_confirm';
export const SHOPPING_CLEAR_ALL_SHEET = 'sheet_shopping_clear_all_confirm';
// G2 «Додати N позицій»: new and changed rows stay lit this long.
export const HIGHLIGHT_MS = 2000;
const BOUGHT = 'bought';

// Read in handlers only; kept outside the component so render stays pure.
const now = () => Date.now();

type MenuKey = 'clearAll';

const SORTS: readonly ShoppingSort[] = ['department', 'recipe'];
type Sheet =
  'menu' | 'item' | 'unit' | 'department' | 'sources' | 'clearBought' | 'clearAll' | null;

interface Draft {
  id: string;
  amountText: string;
  unit: Unit;
  department: DepartmentId;
  note: string;
}

// G1 · Список покупок (docs/06-interactions/G-shopping.md), variant Б: the list runs to the
// bottom and adding hides behind a flat «+» over the tab bar. Fully on the device; changes reach
// the server through the sync queue.
export const ShoppingListScreen = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as RecipeLocale;
  const router = useRouter();
  const format = useCookingFormat();
  const catalogue = useProductCatalogue();
  const { theme } = useUnistyles();
  const showToast = useToastStore(state => state.show);
  const itemsById = useShoppingListStore(state => state.items);
  const sort = useShoppingListStore(state => state.sort);
  const collapsed = useShoppingListStore(state => state.collapsed);
  const highlighted = useShoppingListStore(state => state.highlighted);
  const { guardShopping } = useLimitGates();
  const book = useBookRecipes();
  const device = useDeviceRecipes();
  const isCooking = useCookingSessionStore(state => selectActiveSession(state) !== null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<AddMode>('product');
  const [text, setText] = useState('');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [sourcesOf, setSourcesOf] = useState<string | null>(null);

  const items = useMemo(() => Object.values(itemsById), [itemsById]);
  const { sections, bought } = useMemo(() => groupItems(items, sort), [items, sort]);
  const openCount = items.length - bought.length;

  // Other devices' changes arrive when the list comes on screen.
  useFocusEffect(
    useCallback(() => {
      void receiveShopping();
    }, []),
  );

  useEffect(() => {
    if (highlighted.length === 0) return;
    const timer = setTimeout(
      () => useShoppingListStore.getState().setHighlighted([]),
      HIGHLIGHT_MS,
    );
    return () => clearTimeout(timer);
  }, [highlighted]);

  const unitLabel = (unit: Unit, amount: number | null = 1) =>
    t(`units.${unit}`, { count: amount ?? 1 });

  // A row typed without an amount shows no quantity; «до смаку» is its own quantity.
  const quantityOf = (item: Pick<ShoppingItem, 'amount' | 'unit'>) =>
    item.amount === null && item.unit !== 'toTaste' ? undefined : format.quantity(item);

  const sourceLabel = (item: ShoppingItem) =>
    item.sources.length === 0
      ? undefined
      : t('shopping.fromRecipes', {
          count: item.sources.length,
          titles: item.sources.map(source => source.title).join(', '),
        });

  const sectionTitle = (section: ShoppingSection) =>
    section.key.kind === 'department'
      ? t(`shopping.departments.${section.key.id}`)
      : section.key.kind === 'recipe'
        ? section.key.title
        : t('shopping.manual');

  const openAddRecipes = () => {
    track('shopping_add_recipes_opened', { source: 'empty' });
    router.push('/shopping/add-recipes');
  };

  // «Продукт»: products from the catalogue in the dock, the typed part in bold blue.
  const hits = useMemo<ProductHit[]>(
    () =>
      isAddOpen && addMode === 'product'
        ? matchProducts(catalogue.products, text, locale).map(product => {
            const name = productName(product, locale);
            return {
              id: product.id,
              name,
              department: t(`shopping.departments.${product.department}`),
              range: matchRange(name, text),
            };
          })
        : [],
    [isAddOpen, addMode, catalogue.products, text, locale, t],
  );

  // «Рецепт»: the recipes G2 offers (the book and those on the device), by title or ingredient,
  // as soon as something is typed.
  const recipeResults = useMemo(() => {
    if (!isAddOpen || addMode !== 'recipe' || text.trim().length === 0) return [];
    const known = new Map<string, Recipe>();
    device.data?.forEach(recipe => known.set(recipe.id, recipe));
    book.data?.forEach(recipe => known.set(recipe.id, recipe));
    return [...known.values()].filter(recipe => matchesQuery(recipeItem(recipe, 0), text));
  }, [isAddOpen, addMode, text, device.data, book.data]);

  const openAdd = () => {
    setIsAddOpen(true);
    setText('');
  };

  const changeAddMode = (mode: AddMode) => {
    setAddMode(mode);
    setText('');
  };

  const closeAdd = () => {
    setIsAddOpen(false);
    setText('');
  };

  // A recipe picked under «Рецепт»: its ingredients for its own servings, merged like G2's.
  // J1 · «Список покупок»: a second recipe opens J1 without a subscription.
  const addFoundRecipe = (recipe: Recipe) =>
    guardShopping([recipe.id], () => {
      const added = addRecipe(recipe, recipe.servings, [], now());
      useShoppingListStore.getState().setHighlighted([...added.addedIds, ...added.mergedIds]);
      track('shopping_items_added', {
        source: 'add_bar',
        recipe_id: recipe.id,
        items_count: added.count,
      });
      closeAdd();
      if (added.count > 0) showToast(t('recipe.shoppingAdded', { count: added.count }));
    });

  // «Підказка або клавіша «Готово»»: the row goes to its department (the catalogue's, «Інше»
  // without it); the field clears and the keyboard stays open for the next one. «Готово» links
  // the product whose name or synonym is exactly what was typed.
  const addEntry = (name: string, productId: string | undefined) => {
    addItems([{ name, amount: null, unit: 'pcs', ...(productId ? { productId } : {}) }], now());
    track('shopping_item_added_manually', { has_product_id: productId !== undefined });
    setText('');
  };

  const addTyped = () => {
    if (!isAddOpen || addMode !== 'product') return;
    const name = text.trim();
    if (!name) return;
    const product = findProductByName(catalogue.products, name, locale);
    if (product) addEntry(productName(product, locale), product.id);
    else addEntry(name, undefined);
  };

  const addHit = (hit: ProductHit) => addEntry(hit.name, hit.id);

  const toggle = (item: ShoppingItem) => {
    feedback('light');
    setChecked(item.id, !item.checked, now());
    track('shopping_item_checked', {
      item_id: item.id,
      checked: !item.checked,
      has_recipes: item.sources.length > 0,
    });
  };

  const remove = (item: ShoppingItem, source: 'swipe' | 'sheet') => {
    const removed = deleteItems([item.id], now());
    track('shopping_item_deleted', { item_id: item.id, source });
    showToast(t('shopping.deleted'), {
      label: t('common.undo'),
      onPress: () => restoreItems(removed, now()),
    });
  };

  const openItem = (item: ShoppingItem) => {
    track('shopping_item_opened', { item_id: item.id });
    setDraft({
      id: item.id,
      amountText: item.amount === null ? '' : String(item.amount),
      unit: item.unit,
      department: item.department,
      note: item.note ?? '',
    });
    setSheet('item');
  };

  const draftAmount = draft ? parseAmount(draft.amountText) : null;
  const draftItem = draft ? itemsById[draft.id] : undefined;

  const saveDraft = () => {
    if (!draft || draftAmount === undefined) return;
    const edit: ItemEdit = {
      amount: draftAmount,
      unit: draft.unit,
      department: draft.department,
      note: draft.note,
    };
    const changed = editItem(draft.id, edit, now());
    setSheet(null);
    setDraft(null);
    if (changed.length > 0) {
      track('shopping_item_edited', { item_id: draft.id, changed_fields: changed });
    }
  };

  const deleteDraft = () => {
    setSheet(null);
    setDraft(null);
    if (draftItem) remove(draftItem, 'sheet');
  };

  const openSources = (item: ShoppingItem) => {
    const [only] = item.sources;
    if (item.sources.length === 1 && only) {
      track('shopping_source_recipe_opened', { recipe_id: only.recipeId });
      router.push({ pathname: '/recipe/[id]', params: { id: only.recipeId } });
      return;
    }
    setSourcesOf(item.id);
    setSheet('sources');
  };

  const openSourceRecipe = (recipeId: string) => {
    setSheet(null);
    setSourcesOf(null);
    track('shopping_source_recipe_opened', { recipe_id: recipeId });
    router.push({ pathname: '/recipe/[id]', params: { id: recipeId } });
  };

  const toggleSection = (id: string) => {
    const isCollapsed = !collapsed.includes(id);
    useShoppingListStore.getState().setCollapsed(id, isCollapsed);
    track('shopping_section_toggled', { section: id, collapsed: isCollapsed });
  };

  const share = () => {
    const list = shoppingListText(items, {
      department: id => t(`shopping.departments.${id}`),
      line: item => {
        const quantity = quantityOf(item);
        const line = quantity ? t('shopping.itemLabel', { name: item.name, quantity }) : item.name;
        return item.note ? t('shopping.shareNote', { line, note: item.note }) : line;
      },
    });
    void shareShoppingList({ title: t('tabs.shopping'), text: list }).then(shared => {
      if (shared) track('shopping_list_shared', { items_count: openCount });
    });
  };

  const selectMenu = (key: MenuKey) => {
    if (key === 'clearAll') setSheet('clearAll');
  };

  // «За відділами / За рецептами»: the switch under the title (variant Б).
  const changeSort = (next: ShoppingSort) => {
    if (next === sort) return;
    useShoppingListStore.getState().setSort(next);
    track('shopping_sort_changed', { sort: next });
  };

  const confirmClearBought = () => {
    setSheet(null);
    const removed = clearBought(now());
    track('shopping_bought_cleared', { count: removed.length });
  };

  const confirmClearAll = () => {
    setSheet(null);
    const removed = clearAll(now());
    track('shopping_list_cleared', { count: removed.length });
  };

  const row = (item: ShoppingItem, sectionId: string) => (
    <SwipeToDelete
      key={`${sectionId}-${item.id}`}
      onDelete={() => remove(item, 'swipe')}
      deleteLabel={t('shopping.delete')}
      testID={`shopping-swipe-${item.id}`}
    >
      <ShoppingRow
        id={item.id}
        name={item.name}
        quantity={quantityOf(item)}
        note={item.note}
        sourceLabel={sourceLabel(item)}
        isChecked={item.checked}
        isHighlighted={highlighted.includes(item.id)}
        onToggle={() => toggle(item)}
        onOpen={() => openItem(item)}
        onSources={() => openSources(item)}
      />
    </SwipeToDelete>
  );

  const sectionHead = (id: string, title: string, count: number) => {
    const isCollapsed = collapsed.includes(id);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('shopping.sectionLabel', { title, count })}
        accessibilityState={{ expanded: !isCollapsed }}
        onPress={() => toggleSection(id)}
        style={({ pressed }) => [styles.sectionHead, pressed && styles.pressed]}
        testID={`shopping-section-${id}`}
      >
        <View style={styles.sectionTitle}>
          <StyledText variant="titleSm" accent numberOfLines={2}>
            {title}
          </StyledText>
        </View>
        <StyledText variant="meta" secondary>
          {String(count)}
        </StyledText>
        <Icon name={isCollapsed ? 'chev' : 'chevdown'} size={theme.metrics.iconButtonSmGlyph} />
      </Pressable>
    );
  };

  // What the dock shows between the switch and the field; nothing until there is something.
  const dockResults =
    addMode === 'product' ? (
      hits.length > 0 ? (
        <ProductHits hits={hits} onPick={addHit} testID="shopping-suggestions" />
      ) : null
    ) : text.trim().length === 0 ? null : recipeResults.length > 0 ? (
      <View testID="shopping-recipe-results">
        {recipeResults.map((recipe, index) => (
          <ListItem
            key={recipe.id}
            title={recipe.title}
            icon="book"
            onPress={() => addFoundRecipe(recipe)}
            hasDivider={index > 0}
            testID={`shopping-recipe-${recipe.id}`}
          />
        ))}
      </View>
    ) : (
      <StyledText variant="caption" secondary testID="shopping-recipe-none">
        {t('shopping.add.emptySearch')}
      </StyledText>
    );

  const sourcesItem = sourcesOf ? itemsById[sourcesOf] : undefined;

  return (
    <Screen hasTopInset testID="screen-G1">
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.title}>
            <StyledText variant="titleLg" accessibilityRole="header">
              {t('tabs.shopping')}
            </StyledText>
            {items.length > 0 && (
              <StyledText variant="meta" secondary testID="shopping-left">
                {t('shopping.progress.left', { left: openCount, total: items.length })}
              </StyledText>
            )}
          </View>
          {items.length > 0 && (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              testID="shopping-progress"
            >
              <RingProgress
                progress={bought.length / items.length}
                size={theme.metrics.miniPanelRing}
                thickness={(theme.metrics.miniPanelRing - theme.metrics.miniPanelRingInner) / 2}
              >
                <StyledText variant="timerXs">
                  {t('shopping.progress.ring', { done: bought.length, total: items.length })}
                </StyledText>
              </RingProgress>
            </View>
          )}
          <IconButton
            icon="share"
            accessibilityLabel={t('shopping.share')}
            onPress={share}
            isDisabled={openCount === 0}
            testID="shopping-share"
          />
          <IconButton
            icon="more"
            accessibilityLabel={t('shopping.menu.title')}
            onPress={() => setSheet('menu')}
            testID="shopping-more"
          />
        </View>
        {items.length > 0 && (
          <SegmentedControl
            options={SORTS.map(value => ({
              value,
              label: t(
                value === 'department' ? 'shopping.menu.byDepartment' : 'shopping.menu.byRecipe',
              ),
            }))}
            selectedValue={sort}
            onChange={changeSort}
            testID="shopping-sort"
          />
        )}
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {items.length === 0 && (
          <View style={styles.empty}>
            <EmptyState
              icon="cart"
              title={t('shopping.empty.title')}
              message={t('shopping.empty.message')}
              action={{ label: t('shopping.addRecipes'), onPress: openAddRecipes }}
              testID="shopping-empty"
            />
          </View>
        )}
        {sections.map(section => (
          <View key={section.id} style={styles.section}>
            {sectionHead(section.id, sectionTitle(section), section.items.length)}
            {!collapsed.includes(section.id) && section.items.map(item => row(item, section.id))}
          </View>
        ))}
        {bought.length > 0 && (
          <View style={styles.section}>
            {sectionHead(BOUGHT, t('shopping.bought'), bought.length)}
            {!collapsed.includes(BOUGHT) && (
              <>
                {bought.map(item => row(item, BOUGHT))}
                <View style={styles.boughtActions}>
                  <Button
                    label={t('shopping.clearBought')}
                    variant="ghost"
                    size="md"
                    icon="trash"
                    onPress={() => setSheet('clearBought')}
                    testID="shopping-clear-bought"
                  />
                </View>
              </>
            )}
          </View>
        )}
      </ScrollView>
      <AddDock
        isOpen={isAddOpen}
        mode={addMode}
        query={text}
        caption={hits.length > 0 ? t('shopping.dock.found', { count: hits.length }) : undefined}
        isRaised={isCooking}
        onOpen={openAdd}
        onClose={closeAdd}
        onModeChange={changeAddMode}
        onQuery={setText}
        onSubmit={addTyped}
        testID="shopping-add-dock"
      >
        {dockResults}
      </AddDock>
      <MenuSheet
        code={SHOPPING_MENU_SHEET}
        isOpen={sheet === 'menu'}
        title={t('shopping.menu.title')}
        items={[
          {
            key: 'clearAll',
            label: t('shopping.menu.clearAll'),
            icon: 'trash',
            isDanger: true,
            isDisabled: items.length === 0,
          },
        ]}
        onSelect={selectMenu}
        onDismiss={() => setSheet(null)}
        testID="shopping-menu"
      />
      <MenuSheet
        code={SHOPPING_SOURCES_SHEET}
        isOpen={sheet === 'sources'}
        title={t('shopping.sourcesTitle')}
        items={(sourcesItem?.sources ?? []).map(source => ({
          key: source.recipeId,
          label: source.title,
          icon: 'book' as const,
        }))}
        onSelect={openSourceRecipe}
        onDismiss={() => {
          setSheet(null);
          setSourcesOf(null);
        }}
        testID="shopping-sources"
      />
      <ShoppingItemSheet
        isOpen={sheet === 'item' && !!draft && !!draftItem}
        name={draftItem?.name ?? ''}
        amountText={draft?.amountText ?? ''}
        amountError={draftAmount === undefined ? t('shopping.item.amountError') : undefined}
        unitLabel={draft ? unitLabel(draft.unit, draftAmount ?? 1) : ''}
        departmentLabel={draft ? t(`shopping.departments.${draft.department}`) : ''}
        note={draft?.note ?? ''}
        onAmountText={amountText => setDraft(current => current && { ...current, amountText })}
        onNote={note => setDraft(current => current && { ...current, note })}
        onUnit={() => setSheet('unit')}
        onDepartment={() => setSheet('department')}
        onSave={saveDraft}
        onDelete={deleteDraft}
        onDismiss={() => {
          setSheet(null);
          setDraft(null);
        }}
      />
      <UnitSheet
        isOpen={sheet === 'unit' && !!draft}
        selected={draft?.unit ?? 'pcs'}
        labelOf={unit => unitLabel(unit)}
        onSelect={unit => {
          setDraft(current => current && { ...current, unit });
          setSheet('item');
        }}
        onDismiss={() => setSheet('item')}
      />
      <DepartmentSheet
        isOpen={sheet === 'department' && !!draft}
        selected={draft?.department ?? 'other'}
        onSelect={department => {
          setDraft(current => current && { ...current, department });
          setSheet('item');
        }}
        onDismiss={() => setSheet('item')}
      />
      <ConfirmSheet
        code={SHOPPING_CLEAR_BOUGHT_SHEET}
        isOpen={sheet === 'clearBought'}
        title={t('shopping.clearBoughtConfirm.title')}
        message={t('shopping.clearBoughtConfirm.message', { count: bought.length })}
        confirmLabel={t('shopping.clearBought')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmClearBought}
        onDismiss={() => setSheet(null)}
        testID="shopping-clear-bought-confirm"
      />
      <ConfirmSheet
        code={SHOPPING_CLEAR_ALL_SHEET}
        isOpen={sheet === 'clearAll'}
        title={t('shopping.clearAllConfirm.title')}
        message={t('shopping.clearAllConfirm.message')}
        confirmLabel={t('shopping.menu.clearAll')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmClearAll}
        onDismiss={() => setSheet(null)}
        testID="shopping-clear-all-confirm"
      />
    </Screen>
  );
};
