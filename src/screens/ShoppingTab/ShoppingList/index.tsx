import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { productName } from '~/domain/products/catalog';
import type { RecipeLocale } from '~/domain/recipe/types';
import { findProductByName, matchProducts } from '~/domain/search/match';
import { type DepartmentId } from '~/domain/shopping/departments';
import { groupItems, type ShoppingSection } from '~/domain/shopping/group';
import { shoppingListText } from '~/domain/shopping/share';
import type { ShoppingItem } from '~/domain/shopping/types';
import { parseAmount } from '~/domain/units/parse';
import type { Unit } from '~/domain/units/types';
import { useProductCatalogue } from '~/shared/api/queries/products';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { track } from '~/shared/services/analytics';
import { feedback } from '~/shared/services/haptics';
import { shareShoppingList } from '~/shared/services/share';
import {
  addItems,
  clearAll,
  clearBought,
  deleteItems,
  editItem,
  type ItemEdit,
  receiveShopping,
  restoreItems,
  setChecked,
} from '~/shared/services/shopping';
import { useShoppingListStore } from '~/shared/store/shoppingList';
import { useToastStore } from '~/shared/store/toast';
import { Button } from '~/shared/ui/components/Button';
import { EmptyState } from '~/shared/ui/components/EmptyState';
import { IconButton } from '~/shared/ui/components/IconButton';
import { Screen } from '~/shared/ui/components/Screen';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';
import { Icon } from '~/shared/ui/icons/Icon';
import { ConfirmSheet } from '~/widgets/ConfirmSheet';
import { MenuSheet } from '~/widgets/MenuSheet';
import { ProductSuggestions } from '~/widgets/ProductSuggestions';
import type { ProductSuggestion } from '~/widgets/ProductSuggestions/types';
import { SwipeToDelete } from '~/widgets/SwipeToDelete';
import { UnitSheet } from '~/widgets/UnitSheet';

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

type MenuKey = 'sortDepartment' | 'sortRecipe' | 'clearAll';
type Sheet =
  'menu' | 'item' | 'unit' | 'department' | 'sources' | 'clearBought' | 'clearAll' | null;

interface Draft {
  id: string;
  amountText: string;
  unit: Unit;
  department: DepartmentId;
  note: string;
}

// G1 · Список покупок (docs/06-interactions/G-shopping.md). Fully on the device; changes reach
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

  const openAddRecipes = (source: 'header' | 'empty') => {
    track('shopping_add_recipes_opened', { source });
    router.push('/shopping/add-recipes');
  };

  // «Поле «Додати» вгорі»: products from the catalogue under the field.
  const suggestions = useMemo<ProductSuggestion[]>(
    () =>
      matchProducts(catalogue.products, text, locale).map(product => ({
        id: product.id,
        name: productName(product, locale),
      })),
    [catalogue.products, text, locale],
  );

  // «Підказка або клавіша «Готово»»: the row goes to its department (the catalogue's, «Інше»
  // without it); the field clears and the keyboard stays open for the next one. «Готово» links
  // the product whose name or synonym is exactly what was typed.
  const addEntry = (name: string, productId: string | undefined) => {
    addItems([{ name, amount: null, unit: 'pcs', ...(productId ? { productId } : {}) }], now());
    track('shopping_item_added_manually', { has_product_id: productId !== undefined });
    setText('');
  };

  const addTyped = () => {
    const name = text.trim();
    if (!name) return;
    const product = findProductByName(catalogue.products, name, locale);
    if (product) addEntry(productName(product, locale), product.id);
    else addEntry(name, undefined);
  };

  const addSuggested = (suggestion: ProductSuggestion) => addEntry(suggestion.name, suggestion.id);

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
    if (key === 'clearAll') {
      setSheet('clearAll');
      return;
    }
    setSheet(null);
    const next = key === 'sortDepartment' ? 'department' : 'recipe';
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

  const sourcesItem = sourcesOf ? itemsById[sourcesOf] : undefined;

  return (
    <Screen hasTopInset testID="screen-G1">
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.title}>
            <StyledText variant="titleLg" accessibilityRole="header">
              {t('tabs.shopping')}
            </StyledText>
          </View>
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
        <TextInputField
          value={text}
          onChangeText={setText}
          onSubmitEditing={addTyped}
          placeholder={t('shopping.addPlaceholder')}
          icon="plus"
          returnKeyType="done"
          submitBehavior="submit"
          testID="shopping-add"
        />
        <ProductSuggestions
          suggestions={suggestions}
          onPick={addSuggested}
          testID="shopping-suggestions"
        />
        {items.length > 0 && (
          <View style={styles.boughtActions}>
            <Button
              label={t('shopping.addRecipes')}
              variant="ghost"
              size="md"
              icon="book"
              onPress={() => openAddRecipes('header')}
              testID="shopping-add-recipes"
            />
          </View>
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
              action={{ label: t('shopping.addRecipes'), onPress: () => openAddRecipes('empty') }}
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
      <MenuSheet
        code={SHOPPING_MENU_SHEET}
        isOpen={sheet === 'menu'}
        title={t('shopping.menu.title')}
        items={[
          {
            key: 'sortDepartment',
            label: t('shopping.menu.byDepartment'),
            icon: sort === 'department' ? 'check' : 'list',
          },
          {
            key: 'sortRecipe',
            label: t('shopping.menu.byRecipe'),
            icon: sort === 'recipe' ? 'check' : 'book',
          },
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
