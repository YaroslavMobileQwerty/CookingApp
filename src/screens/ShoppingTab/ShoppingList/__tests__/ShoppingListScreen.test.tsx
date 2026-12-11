import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import type { ShoppingItem } from '~/domain/shopping/types';
import { ShoppingListScreen } from '~/screens/ShoppingTab/ShoppingList';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useShoppingListStore } from '~/shared/store/shoppingList';
import { useSyncQueueStore } from '~/shared/store/syncQueue';
import { useToastStore } from '~/shared/store/toast';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const item = (id: string, overrides: Partial<ShoppingItem> = {}): ShoppingItem => ({
  id,
  name: id,
  amount: 1,
  unit: 'pcs',
  department: 'other',
  checked: false,
  sources: [],
  addedAt: 1,
  ...overrides,
});

const seed = (...items: ShoppingItem[]) =>
  useShoppingListStore.setState({
    items: Object.fromEntries(items.map(entry => [entry.id, entry])),
  });

const items = () => useShoppingListStore.getState().items;

const renderScreen = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } })}
    >
      <GestureHandlerRootView>
        <ShoppingListScreen />
      </GestureHandlerRootView>
    </QueryClientProvider>,
  );

// «Додати» → «Продукт»: the half opens into the field.
const productField = async () => {
  await fireEvent.press(screen.getByTestId('shopping-add-open'));
  return screen.getByTestId('shopping-add-product-field');
};

const recipeField = async () => {
  await fireEvent.press(screen.getByTestId('shopping-add-open'));
  await fireEvent.press(screen.getByTestId('shopping-add-mode-recipe'));
  return screen.getByTestId('shopping-add-recipe-field');
};

describe('ShoppingListScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useShoppingListStore.setState({
      items: {},
      departmentByKey: {},
      sort: 'department',
      collapsed: [],
      highlighted: [],
    });
    useSyncQueueStore.setState({ entries: [] });
  });

  afterEach(flushDelayedWrites);

  it('G1 · the empty list leads to G2', async () => {
    await renderScreen();

    expect(screen.getByTestId('shopping-empty')).toBeTruthy();
    await fireEvent.press(screen.getByText('Додати рецепти'));

    expect(mockRouter.push).toHaveBeenCalledWith('/shopping/add-recipes');
    expect(track).toHaveBeenCalledWith('shopping_add_recipes_opened', { source: 'empty' });
  });

  it('G1 · «Готово» adds nothing that is not in the catalogue', async () => {
    await renderScreen();

    const field = await productField();
    await fireEvent.changeText(field, 'молок');
    await fireEvent(field, 'submitEditing');

    expect(Object.values(items())).toEqual([]);
    expect(screen.getByTestId('shopping-add-product-field').props.value).toBe('молок');
  });

  it('G1 · «Додати «…»» adds a typed item to «Інше» and clears the field', async () => {
    await renderScreen();

    await fireEvent.changeText(await productField(), ' Серветки ');
    await fireEvent.press(screen.getByText('Додати «Серветки»'));

    expect(Object.values(items())).toEqual([
      expect.objectContaining({ name: 'Серветки', amount: null, department: 'other' }),
    ]);
    expect(track).toHaveBeenCalledWith('shopping_item_added_manually', { has_product_id: false });
    expect(screen.getByTestId('shopping-add-product-field').props.value).toBe('');
    expect(screen.getByTestId('shopping-section-other')).toHaveTextContent(/Інше/);
    expect(useSyncQueueStore.getState().entries).toHaveLength(1);
  });

  it('G1 · «Готово» on a catalogue name links the product and files it in its department', async () => {
    await renderScreen();

    const field = await productField();
    await fireEvent.changeText(field, 'молоко');
    await fireEvent(field, 'submitEditing');

    expect(Object.values(items())).toEqual([
      expect.objectContaining({ name: 'Молоко', productId: 'milk', department: 'dairyEggs' }),
    ]);
    expect(track).toHaveBeenCalledWith('shopping_item_added_manually', { has_product_id: true });
  });

  it('G1 · a suggestion turns into a check; the field keeps the text for the next one', async () => {
    await renderScreen();

    await fireEvent.changeText(await productField(), 'карто');
    expect(screen.getByTestId('shopping-add-caption')).toHaveTextContent('1 продукт');
    expect(screen.getByLabelText('Додати «Картопля», Овочі й фрукти')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('shopping-suggestions-potato'));

    expect(Object.values(items())).toEqual([
      expect.objectContaining({ name: 'Картопля', productId: 'potato', department: 'produce' }),
    ]);
    expect(track).toHaveBeenCalledWith('shopping_item_added_manually', { has_product_id: true });
    expect(screen.getByTestId('shopping-add-product-field').props.value).toBe('карто');
    const added = screen.getByTestId('shopping-suggestions-potato');
    expect(added).toHaveAccessibleName('«Картопля» вже в списку, Овочі й фрукти');
    expect(added).toBeDisabled();

    // Already in the list: a second tap adds nothing.
    await fireEvent.press(added);
    expect(Object.values(items())).toHaveLength(1);
  });

  it('G1 · «+» opens the dock; «Рецепт» searches recipes; a tap outside closes it', async () => {
    await renderScreen();

    expect(screen.queryByTestId('shopping-add-dock')).toBeNull();
    const field = await recipeField();
    expect(screen.queryByTestId('shopping-add-open')).toBeNull();

    await fireEvent.changeText(field, 'суші-бургер');
    expect(screen.getByTestId('shopping-recipe-none')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('shopping-add-close'));
    expect(screen.queryByTestId('shopping-add-dock')).toBeNull();
    expect(screen.getByTestId('shopping-add-open')).toBeTruthy();
  });

  it('G1 · the check by a found recipe adds its ingredients and the dock stays', async () => {
    await renderScreen();

    await fireEvent.changeText(await recipeField(), 'омлет');
    const hit = 'shopping-recipe-results-ref-spinach-omelette';
    await waitFor(() => expect(screen.getByTestId(`${hit}-add`)).toBeTruthy());
    await fireEvent.press(screen.getByTestId(`${hit}-add`));

    expect(Object.values(items()).length).toBeGreaterThan(0);
    expect(track).toHaveBeenCalledWith(
      'shopping_items_added',
      expect.objectContaining({ source: 'add_bar', recipe_id: 'ref-spinach-omelette' }),
    );
    expect(useToastStore.getState().message).toMatch(/Додано/);
    expect(screen.getByTestId('shopping-add-recipe-field').props.value).toBe('омлет');
    expect(screen.getByTestId(`${hit}-add`)).toBeDisabled();
  });

  it('G1 · the photo and title of a found recipe open it', async () => {
    await renderScreen();

    await fireEvent.changeText(await recipeField(), 'омлет');
    const hit = 'shopping-recipe-results-ref-spinach-omelette';
    await waitFor(() => expect(screen.getByTestId(`${hit}-open`)).toBeTruthy());
    await fireEvent.press(screen.getByTestId(`${hit}-open`));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: 'ref-spinach-omelette' },
    });
    expect(track).toHaveBeenCalledWith('shopping_found_recipe_opened', {
      recipe_id: 'ref-spinach-omelette',
    });
    expect(items()).toEqual({});
    expect(screen.getByTestId('shopping-add-recipe-field')).toBeTruthy();
  });

  it('G1 · groups by department and moves a checked item to «Куплено»', async () => {
    seed(
      item('Цибуля', { department: 'produce', amount: 4 }),
      item('Хліб', { department: 'bakery' }),
    );
    await renderScreen();

    expect(screen.getByTestId('shopping-section-produce')).toHaveTextContent(/Овочі й фрукти/);
    expect(screen.getByTestId('shopping-section-bakery')).toHaveTextContent(/Хліб і випічка/);
    expect(screen.getByText('4 шт')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('shopping-check-Цибуля'));

    expect(items()['Цибуля']?.checked).toBe(true);
    expect(screen.getByTestId('shopping-section-bought')).toHaveTextContent(/Куплено/);
    expect(screen.queryByTestId('shopping-section-produce')).toBeNull();
    expect(track).toHaveBeenCalledWith('shopping_item_checked', {
      item_id: 'Цибуля',
      checked: true,
      has_recipes: false,
    });
  });

  it('G1 · a section header folds the section', async () => {
    seed(item('Хліб', { department: 'bakery' }));
    await renderScreen();

    await fireEvent.press(screen.getByTestId('shopping-section-bakery'));

    expect(screen.queryByTestId('shopping-row-Хліб')).toBeNull();
    expect(track).toHaveBeenCalledWith('shopping_section_toggled', {
      section: 'bakery',
      collapsed: true,
    });
  });

  it('G1 · a swipe deletes the item and «Скасувати» brings it back', async () => {
    seed(item('Хліб'));
    await renderScreen();

    await fireEvent(screen.getByTestId('shopping-swipe-Хліб-content'), 'accessibilityAction', {
      nativeEvent: { actionName: 'delete' },
    });

    expect(items()['Хліб']).toBeUndefined();
    expect(track).toHaveBeenCalledWith('shopping_item_deleted', {
      item_id: 'Хліб',
      source: 'swipe',
    });
    expect(useToastStore.getState().message).toBe('Видалено');

    await act(() => useToastStore.getState().action?.onPress());
    expect(items()['Хліб']).toBeDefined();
  });

  it('G3 · edits the amount, department and note', async () => {
    seed(item('Сир', { amount: 200, unit: 'g' }));
    await renderScreen();

    await fireEvent.press(screen.getByTestId('shopping-open-Сир'));
    expect(track).toHaveBeenCalledWith('shopping_item_opened', { item_id: 'Сир' });

    await fireEvent.changeText(screen.getByTestId('shopping-item-amount'), 'abc');
    expect(screen.getByText('Введи число або дріб')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('shopping-item-amount'), '1/2');
    await fireEvent.press(screen.getByTestId('shopping-item-unit'));
    await fireEvent.press(screen.getByTestId('unit-kg'));
    await fireEvent.press(screen.getByTestId('shopping-item-department'));
    await fireEvent.press(screen.getByTestId('department-dairyEggs'));
    await fireEvent.changeText(screen.getByTestId('shopping-item-note'), 'твердий');
    await fireEvent.press(screen.getByTestId('shopping-item-save'));

    expect(items()['Сир']).toMatchObject({
      amount: 0.5,
      unit: 'kg',
      department: 'dairyEggs',
      note: 'твердий',
    });
    expect(useShoppingListStore.getState().departmentByKey['n:сир']).toBe('dairyEggs');
    expect(track).toHaveBeenCalledWith('shopping_item_edited', {
      item_id: 'Сир',
      changed_fields: ['amount', 'unit', 'department', 'note'],
    });
    expect(screen.getByTestId('shopping-note-Сир')).toHaveTextContent('твердий');
  });

  it('G3 · «Видалити» deletes the item with an undo toast', async () => {
    seed(item('Сир'));
    await renderScreen();

    await fireEvent.press(screen.getByTestId('shopping-open-Сир'));
    await fireEvent.press(screen.getByTestId('shopping-item-delete'));

    expect(items()['Сир']).toBeUndefined();
    expect(track).toHaveBeenCalledWith('shopping_item_deleted', {
      item_id: 'Сир',
      source: 'sheet',
    });
    expect(useToastStore.getState().action?.label).toBe('Скасувати');
  });

  it('G1 · «з рецепта …» opens the recipe, or a sheet when there are several', async () => {
    seed(
      item('Буряк', {
        sources: [{ recipeId: 'r1', title: 'Борщ', amount: 1, unit: 'pcs' }],
      }),
      item('Цибуля', {
        sources: [
          { recipeId: 'r1', title: 'Борщ', amount: 1, unit: 'pcs' },
          { recipeId: 'r2', title: 'Плов', amount: 2, unit: 'pcs' },
        ],
      }),
    );
    await renderScreen();

    expect(screen.getByText('з рецепта: Борщ')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('shopping-sources-Буряк'));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: 'r1' },
    });

    await fireEvent.press(screen.getByTestId('shopping-sources-Цибуля'));
    await fireEvent.press(screen.getByTestId('shopping-sources-r2'));
    expect(mockRouter.push).toHaveBeenLastCalledWith({
      pathname: '/recipe/[id]',
      params: { id: 'r2' },
    });
    expect(track).toHaveBeenCalledWith('shopping_source_recipe_opened', { recipe_id: 'r2' });
  });

  it('G1 · the switch regroups by recipe; the header has no «⋯»', async () => {
    seed(
      item('Буряк', {
        sources: [{ recipeId: 'r1', title: 'Борщ', amount: 1, unit: 'pcs' }],
      }),
      item('Хліб'),
    );
    await renderScreen();

    expect(screen.getByTestId('shopping-left')).toHaveTextContent('лишилось 2 з 2');
    await fireEvent.press(screen.getByTestId('shopping-sort-recipe'));
    expect(useShoppingListStore.getState().sort).toBe('recipe');
    expect(track).toHaveBeenCalledWith('shopping_sort_changed', { sort: 'recipe' });
    expect(screen.getByText('Борщ')).toBeTruthy();
    expect(screen.getByText('Додано вручну')).toBeTruthy();
    expect(screen.queryByTestId('shopping-more')).toBeNull();
  });

  it('G1 · «Очистити куплене» asks first and removes only bought items', async () => {
    seed(item('Хліб', { checked: true }), item('Сир'));
    await renderScreen();

    await fireEvent.press(screen.getByTestId('shopping-clear-bought'));
    await fireEvent.press(screen.getByTestId('shopping-clear-bought-confirm-confirm'));

    expect(Object.keys(items())).toEqual(['Сир']);
    expect(track).toHaveBeenCalledWith('shopping_bought_cleared', { count: 1 });
  });

  it('G1 · «Поділитись» sends the unbought items as text', async () => {
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    seed(
      item('Цибуля', { department: 'produce', amount: 4, note: 'червона' }),
      item('Хліб', { checked: true }),
    );
    await renderScreen();

    await fireEvent.press(screen.getByTestId('shopping-share'));

    expect(share).toHaveBeenCalledWith({
      title: 'Покупки',
      message: 'Овочі й фрукти\n• Цибуля — 4 шт (червона)',
    });
    await act(async () => {});
    expect(track).toHaveBeenCalledWith('shopping_list_shared', { items_count: 1 });
  });

  it('G1 · items just added from G2 are lit up for 2 s', async () => {
    jest.useFakeTimers();
    seed(item('Хліб'));
    useShoppingListStore.setState({ highlighted: ['Хліб'] });
    await renderScreen();

    await act(() => jest.advanceTimersByTime(2000));

    expect(useShoppingListStore.getState().highlighted).toEqual([]);
    jest.useRealTimers();
  });
});
