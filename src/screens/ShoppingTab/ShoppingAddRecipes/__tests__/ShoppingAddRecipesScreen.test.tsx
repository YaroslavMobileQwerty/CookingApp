import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import type { Recipe } from '~/domain/recipe/types';
import { ShoppingAddRecipesScreen } from '~/screens/ShoppingTab/ShoppingAddRecipes';
import { getRecipe } from '~/shared/api/recipes';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useDiscoverStore } from '~/shared/store/discover';
import { useNetworkStore } from '~/shared/store/network';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useRecentRecipesStore } from '~/shared/store/recentRecipes';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useShoppingListStore } from '~/shared/store/shoppingList';
import { useSyncQueueStore } from '~/shared/store/syncQueue';
import { useToastStore } from '~/shared/store/toast';
import { useSubscriptionStore } from '~/shared/store/subscription';

const OMELETTE = 'ref-spinach-omelette';
const MINE = 'own-toast';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  navigate: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

let omelette: Recipe;

const mine = (): Recipe => ({
  ...omelette,
  id: MINE,
  title: 'Тост',
  authorId: 'local',
  source: { type: 'manual' },
  servings: 1,
  ingredients: [{ id: 'bread', name: 'Хліб', amount: 2, unit: 'pcs', optional: false }],
  steps: omelette.steps.map(step => ({ ...step, ingredientIds: [] })),
});

const renderScreen = async (waitFor: string | null = `shopping-add-recipe-${OMELETTE}`) => {
  await render(
    <GestureHandlerRootView>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}
      >
        <ShoppingAddRecipesScreen />
      </QueryClientProvider>
    </GestureHandlerRootView>,
  );
  if (waitFor) await screen.findByTestId(waitFor);
};

const listItems = () => Object.values(useShoppingListStore.getState().items);

describe('ShoppingAddRecipesScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
    const recipe = await getRecipe(OMELETTE, 'uk');
    if (!recipe) throw new Error('No reference omelette');
    omelette = recipe;
  });

  beforeEach(() => {
    // A subscriber, so the free plan's limits stay out of these tests.
    useSubscriptionStore.setState({ activeUntil: Date.now() + 24 * 60 * 60 * 1000 });
    jest.clearAllMocks();
    useSavedRecipesStore.setState({ byId: { [OMELETTE]: 1 } });
    useOwnRecipesStore.setState({ byId: { [MINE]: mine() }, addedAt: { [MINE]: 2 } });
    useRecentRecipesStore.setState({ ids: [] });
    useShoppingListStore.setState({
      items: {},
      departmentByKey: {},
      sort: 'department',
      collapsed: [],
      highlighted: [],
    });
    useSyncQueueStore.setState({ entries: [] });
    useNetworkStore.setState({ isOnline: true });
    useDiscoverStore.setState({ pantry: [] });
  });

  afterEach(flushDelayedWrites);

  it('G2 · picks book recipes with servings, previews and adds them', async () => {
    await renderScreen();

    expect(screen.getByTestId('shopping-add-preview')).toBeDisabled();
    expect(screen.getByTestId('shopping-add-preview')).toHaveTextContent('Обери рецепти');
    await fireEvent.press(screen.getByTestId(`shopping-add-recipe-${MINE}`));
    expect(track).toHaveBeenCalledWith('shopping_recipe_toggled', {
      recipe_id: MINE,
      selected: true,
    });
    await fireEvent.press(screen.getByTestId(`shopping-add-servings-${MINE}-increase`));
    await fireEvent.press(screen.getByTestId(`shopping-add-recipe-${OMELETTE}`));
    expect(screen.getByTestId('shopping-add-preview')).toHaveTextContent('Додати 2 рецепти');

    await fireEvent.press(screen.getByTestId('shopping-add-preview'));
    expect(track).toHaveBeenCalledWith('shopping_preview_opened', { recipes_count: 2 });
    expect(screen.getByText('Хліб — 4 шт')).toBeTruthy();

    // Leave out the first omelette ingredient (its row comes after the toast's bread).
    const rows = screen.getAllByTestId(/^shopping-preview-(?!submit|sheet)/);
    const skipped = rows[1];
    if (!skipped) throw new Error('No omelette row in the preview');
    await fireEvent.press(skipped);
    expect(track).toHaveBeenCalledWith('shopping_preview_item_toggled', {
      selected: false,
      is_pantry: false,
    });

    await fireEvent.press(screen.getByTestId('shopping-preview-submit'));

    const names = listItems().map(item => item.name);
    expect(names).toContain('Хліб');
    expect(names).not.toContain(omelette.ingredients[0]?.name);
    expect(listItems().find(item => item.name === 'Хліб')?.amount).toBe(4);
    expect(useShoppingListStore.getState().highlighted).toHaveLength(listItems().length);
    expect(track).toHaveBeenCalledWith('shopping_items_added', {
      source: 'add_recipes',
      recipes_count: 2,
      items_count: listItems().length,
      merged_count: 0,
      pantry_skipped: 0,
    });
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('G2 · «завжди є вдома» starts unticked in the preview', async () => {
    useDiscoverStore.setState({ pantry: ['salt'] });
    await renderScreen();

    await fireEvent.press(screen.getByTestId(`shopping-add-recipe-${OMELETTE}`));
    await fireEvent.press(screen.getByTestId('shopping-add-preview'));

    expect(screen.getByTestId('shopping-preview-p:salt').props.accessibilityState.checked).toBe(
      false,
    );
    await fireEvent.press(screen.getByTestId('shopping-preview-p:salt'));
    expect(track).toHaveBeenCalledWith('shopping_preview_item_toggled', {
      selected: true,
      is_pantry: true,
    });
    await fireEvent.press(screen.getByTestId('shopping-preview-p:salt'));
    await fireEvent.press(screen.getByTestId('shopping-preview-submit'));

    expect(listItems().some(item => item.productId === 'salt')).toBe(false);
    expect(track).toHaveBeenCalledWith(
      'shopping_items_added',
      expect.objectContaining({ pantry_skipped: 1 }),
    );
  });

  it('G2 · the preview says when a product is already on the list', async () => {
    useShoppingListStore.setState({
      items: {
        a: {
          id: 'a',
          name: 'Хліб',
          amount: 1,
          unit: 'pcs',
          department: 'bakery',
          checked: false,
          sources: [],
          addedAt: 1,
        },
      },
    });
    await renderScreen();

    await fireEvent.press(screen.getByTestId(`shopping-add-recipe-${MINE}`));
    await fireEvent.press(screen.getByTestId('shopping-add-preview'));

    expect(screen.getByText('Хліб — 3 шт')).toBeTruthy();
    expect(screen.getByText('уже в списку · разом 3 шт')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('shopping-preview-submit'));

    expect(listItems()).toHaveLength(1);
    expect(listItems()[0]?.amount).toBe(3);
    expect(track).toHaveBeenCalledWith(
      'shopping_items_added',
      expect.objectContaining({ items_count: 1, merged_count: 1 }),
    );
  });

  it('G2 · «Нещодавні» lists the recipes opened lately', async () => {
    useRecentRecipesStore.setState({ ids: [MINE] });
    await renderScreen();

    await fireEvent.press(screen.getByText('Нещодавні'));

    expect(track).toHaveBeenCalledWith('shopping_recipes_tab_changed', { tab: 'recent' });
    expect(screen.getByTestId(`shopping-add-recipe-${MINE}`)).toBeTruthy();
    expect(screen.queryByTestId(`shopping-add-recipe-${OMELETTE}`)).toBeNull();
  });

  it('G2 · the title opens the recipe and leaves the choice alone', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId(`shopping-add-open-${MINE}`));

    expect(track).toHaveBeenCalledWith('shopping_add_recipe_opened', { recipe_id: MINE });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: MINE },
    });
    expect(track).not.toHaveBeenCalledWith('shopping_recipe_toggled', expect.anything());
    expect(screen.getByTestId('shopping-add-preview')).toBeDisabled();
  });

  it('G2 · «Нещодавні» without recipes says so, without a button', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByText('Нещодавні'));

    expect(screen.getByTestId('shopping-add-empty-recent')).toHaveTextContent(
      /Нещодавніх поки немає/,
    );
    expect(screen.queryByRole('button', { name: /Перейти/ })).toBeNull();
  });

  it('G2 · an empty book opens on «Пошук»; «Моя книга» leads to H1', async () => {
    useSavedRecipesStore.setState({ byId: {} });
    useOwnRecipesStore.setState({ byId: {}, addedAt: {} });
    await renderScreen('shopping-add-search-start');

    expect(screen.getByTestId('shopping-add-search')).toBeTruthy();
    expect(track).not.toHaveBeenCalledWith('shopping_recipes_tab_changed', expect.anything());

    await fireEvent.press(screen.getByText('Моя книга'));
    expect(screen.getByTestId('shopping-add-empty-book')).toHaveTextContent(
      /У книзі поки порожньо/,
    );
    await fireEvent.press(screen.getByText('Перейти в «Мою книгу»'));
    expect(track).toHaveBeenCalledWith('shopping_add_book_opened');
    expect(mockRouter.navigate).toHaveBeenCalledWith('/book');
  });

  it('G2 · search runs over all recipes and needs the network', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByText('Пошук'));
    expect(screen.getByTestId('shopping-add-search-start')).toHaveTextContent(/Знайди рецепт/);

    useNetworkStore.setState({ isOnline: false });
    await fireEvent.changeText(screen.getByTestId('shopping-add-search'), 'омлет');
    await fireEvent(screen.getByTestId('shopping-add-search'), 'submitEditing');
    expect(track).toHaveBeenCalledWith('offline_action_blocked', { action: 'search' });
    expect(useToastStore.getState().message).toBeTruthy();

    useNetworkStore.setState({ isOnline: true });
    await fireEvent(screen.getByTestId('shopping-add-search'), 'submitEditing');
    await screen.findByTestId(`shopping-add-recipe-${OMELETTE}`);
    expect(track).toHaveBeenCalledWith(
      'search_submitted',
      expect.objectContaining({ query_length: 5, scope: 'all', filters_count: 0 }),
    );

    await fireEvent.press(screen.getByTestId(`shopping-add-recipe-${OMELETTE}`));
    expect(track).toHaveBeenCalledWith('shopping_recipe_toggled', {
      recipe_id: OMELETTE,
      selected: true,
    });
  });

  it('J1 · a second recipe without a subscription opens J1 and adds nothing', async () => {
    useSubscriptionStore.setState({ activeUntil: null });
    await renderScreen();

    await fireEvent.press(screen.getByTestId(`shopping-add-recipe-${MINE}`));
    await fireEvent.press(screen.getByTestId(`shopping-add-recipe-${OMELETTE}`));
    await fireEvent.press(screen.getByTestId('shopping-add-preview'));
    await fireEvent.press(screen.getByTestId('shopping-preview-submit'));

    expect(listItems()).toHaveLength(0);
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'shopping_limit' },
    });
  });
});
