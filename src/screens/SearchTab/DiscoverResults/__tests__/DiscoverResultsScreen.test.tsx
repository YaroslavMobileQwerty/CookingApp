import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { DEFAULT_PANTRY } from '~/domain/discover/match';
import { DiscoverResultsScreen } from '~/screens/SearchTab/DiscoverResults';
import { listStarterRecipes } from '~/shared/api/recipes';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useDiscoverStore } from '~/shared/store/discover';
import { useNetworkStore } from '~/shared/store/network';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useShoppingListStore } from '~/shared/store/shoppingList';
import { useSyncQueueStore } from '~/shared/store/syncQueue';
import { useToastStore } from '~/shared/store/toast';

const OMELETTE = 'ref-spinach-omelette';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  navigate: jest.fn(),
  dismiss: jest.fn(),
  canGoBack: jest.fn(() => true),
  canDismiss: jest.fn(() => true),
};
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
const mockCandidates = jest.fn();
const mockCovers = jest.fn((_paths: readonly string[]) => Promise.resolve());
jest.mock('~/shared/services/recipeMedia', () => ({
  ...jest.requireActual('~/shared/services/recipeMedia'),
  cacheRecipeCovers: (paths: readonly string[]) => mockCovers(paths),
}));
jest.mock('~/shared/api/discover', () => ({
  listDiscoverCandidates: (...args: unknown[]) => mockCandidates(...args),
}));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const renderScreen = async () => {
  await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}
    >
      <DiscoverResultsScreen />
    </QueryClientProvider>,
  );
};

const setQuery = (patch: Partial<ReturnType<typeof useDiscoverStore.getState>>) =>
  useDiscoverStore.setState({
    pantry: [...DEFAULT_PANTRY],
    path: 'products',
    products: ['egg', 'spinach'],
    dishTypes: [],
    moods: [],
    cuisines: [],
    difficulties: [],
    negative: [],
    timeLimitMin: 30,
    servings: 2,
    sort: 'match',
    ...patch,
  });

describe('DiscoverResultsScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockCandidates.mockResolvedValue([]);
    useNetworkStore.setState({ isOnline: true });
    useOwnRecipesStore.setState({ byId: {}, addedAt: {} });
    useShoppingListStore.setState({
      items: {},
      departmentByKey: {},
      sort: 'department',
      collapsed: [],
      highlighted: [],
    });
    useSyncQueueStore.setState({ entries: [] });
    useToastStore.setState({ message: null, action: null });
    setQuery({});
  });

  afterEach(flushDelayedWrites);

  it('C5 · shows recipes with what is missing and opens one', async () => {
    await renderScreen();

    const omelette = await screen.findByTestId(`discover-result-missing-${OMELETTE}`);
    expect(omelette).toHaveTextContent(/^Бракує: /);
    // Every recipe on the list uses egg or spinach.
    expect(screen.queryByTestId('discover-result-ref-borscht')).toBeNull();

    await fireEvent.press(screen.getByTestId(`discover-result-open-${OMELETTE}`));
    expect(track).toHaveBeenCalledWith(
      'discover_result_tapped',
      expect.objectContaining({ recipe_id: OMELETTE }),
    );
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: OMELETTE },
    });
  });

  it('C5 · online, the base recipes come in with their covers; offline only the device', async () => {
    const [starter] = (await listStarterRecipes('uk')).filter(recipe => recipe.id === OMELETTE);
    const fromBase = {
      ...starter,
      id: '6f1c2a40-1111-4c55-9a10-000000000001',
      title: 'Омлет із бази',
      coverPhoto: 'recipes/omelette.jpg',
    };
    mockCandidates.mockResolvedValue([fromBase]);
    await renderScreen();

    await screen.findByTestId(`discover-result-${fromBase.id}`);
    expect(screen.getByText('Омлет із бази')).toBeTruthy();
    // The shipped recipes have no covers: once the base answered, they step aside.
    expect(screen.queryByTestId(`discover-result-${OMELETTE}`)).toBeNull();
    expect(mockCandidates).toHaveBeenCalledWith(
      expect.objectContaining({ products: ['egg', 'spinach'] }),
      'uk',
    );
  });

  it('C5 · offline the match runs over the device alone', async () => {
    useNetworkStore.setState({ isOnline: false });
    await renderScreen();

    await screen.findByTestId(`discover-result-${OMELETTE}`);
    expect(mockCandidates).not.toHaveBeenCalled();
  });

  it('C5 · «Додати в покупки» adds only what is missing and offers G1', async () => {
    await renderScreen();
    await screen.findByTestId(`discover-result-add-${OMELETTE}`);

    await fireEvent.press(screen.getByTestId(`discover-result-add-${OMELETTE}`));

    const items = Object.values(useShoppingListStore.getState().items);
    expect(items.length).toBeGreaterThan(0);
    expect(items.some(item => item.productId === 'egg' || item.productId === 'spinach')).toBe(
      false,
    );
    expect(items.some(item => item.productId === 'salt')).toBe(false);
    expect(track).toHaveBeenCalledWith('shopping_items_added', {
      source: 'discover_missing',
      recipe_id: OMELETTE,
      items_count: items.length,
    });
    const toast = useToastStore.getState();
    expect(toast.action?.label).toBe('Відкрити');
    await act(() => toast.action?.onPress());
    expect(mockRouter.navigate).toHaveBeenCalledWith('/shopping');

    // Added: the cart is ticked, and opens the list instead of adding again.
    expect(screen.queryByTestId(`discover-result-add-${OMELETTE}`)).toBeNull();
    const ticked = screen.getByTestId(`discover-result-in-shopping-${OMELETTE}`);
    expect(ticked.props.accessibilityState).toEqual(expect.objectContaining({ selected: true }));
    mockRouter.navigate.mockClear();
    await fireEvent.press(ticked);
    expect(mockRouter.navigate).toHaveBeenCalledWith('/shopping');
    expect(Object.values(useShoppingListStore.getState().items)).toHaveLength(items.length);
  });

  it('C5 · the covers of the first rows are loaded ahead for D1', async () => {
    const [starter] = (await listStarterRecipes('uk')).filter(recipe => recipe.id === OMELETTE);
    const fromBase = {
      ...starter,
      id: '6f1c2a40-1111-4c55-9a10-000000000002',
      coverPhoto: 'base/6f1c2a40/cover.jpg',
    };
    mockCandidates.mockResolvedValue([fromBase]);
    await renderScreen();

    await screen.findByTestId(`discover-result-${fromBase.id}`);
    // The cover of a first row goes to disk whole, for D1.
    expect(mockCovers).toHaveBeenCalledWith(['base/6f1c2a40/cover.jpg']);
  });

  it('C5 · сортування, «Згенерувати» under the list, «×» leaves the flow', async () => {
    await renderScreen();
    await screen.findByTestId(`discover-result-${OMELETTE}`);

    await fireEvent.press(screen.getByText('За часом'));
    expect(track).toHaveBeenCalledWith('discover_sort_changed', { sort: 'time' });
    expect(useDiscoverStore.getState().sort).toBe('time');

    await fireEvent.press(screen.getByTestId('discover-generate'));
    expect(track).toHaveBeenCalledWith('recipe_generate_opened', { source: 'discover' });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/generate',
      params: { from: 'discover' },
    });

    // The button stands under the last recipe (canvas, block F).
    const order = screen
      .getAllByTestId(/^discover-(generate|result-ref-[a-z-]+)$/)
      .map(node => node.props.testID);
    expect(order[order.length - 1]).toBe('discover-generate');
    expect(order.length).toBeGreaterThan(1);

    await fireEvent.press(screen.getByTestId('discover-results-close'));
    expect(track).toHaveBeenCalledWith('discover_results_closed');
    // C5, the path's screen and the entry; the choice stays.
    expect(mockRouter.dismiss).toHaveBeenCalledWith(3);
    expect(useDiscoverStore.getState().products).toEqual(['egg', 'spinach']);
  });

  it('C5 · плашка shows the products and «Змінити» leads back to the path', async () => {
    await renderScreen();

    expect(screen.getByText('Що є вдома')).toBeTruthy();
    expect(screen.getByTestId('discover-query-summary')).toHaveTextContent('Яйця, Шпинат');

    await fireEvent.press(screen.getByTestId('discover-query-change'));
    expect(track).toHaveBeenCalledWith('discover_change_tapped', { path: 'products' });
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('C5 · on «Чого хочеться» the плашка shows the choice and the time', async () => {
    setQuery({ path: 'mood', dishTypes: ['soup'], moods: ['quick'] });
    await renderScreen();

    expect(screen.getByText('Чого хочеться')).toBeTruthy();
    expect(screen.getByTestId('discover-query-summary')).toHaveTextContent('суп, швидке, до 30 хв');
  });

  it('C5 · чип порцій opens the sheet and changes the servings', async () => {
    await renderScreen();
    expect(screen.getByTestId('discover-servings-chip')).toHaveTextContent('2 порції');

    await fireEvent.press(screen.getByTestId('discover-servings-chip'));
    await fireEvent.press(await screen.findByTestId('discover-servings-increase'));

    expect(useDiscoverStore.getState().servings).toBe(3);
    expect(track).toHaveBeenCalledWith('discover_servings_changed', { servings: 3 });
  });

  it('C5 · «Назад» leads to the path screen', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('discover-results-back'));
    expect(track).toHaveBeenCalledWith('nav_back_tapped', { screen: 'C5', method: 'button' });
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('C5 · nothing found: «Згенерувати рецепт» first, «Послабити умови» back to the path', async () => {
    setQuery({ products: ['no-such-product'] });
    await renderScreen();

    expect(await screen.findByTestId('discover-results-empty')).toBeTruthy();
    await fireEvent.press(screen.getByText('Згенерувати рецепт'));
    expect(track).toHaveBeenCalledWith('recipe_generate_opened', { source: 'discover' });

    await fireEvent.press(screen.getByText('Послабити умови'));

    expect(track).toHaveBeenCalledWith('discover_relax_tapped');
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
