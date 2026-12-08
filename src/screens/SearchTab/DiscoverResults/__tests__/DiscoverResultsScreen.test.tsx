import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { DEFAULT_PANTRY } from '~/domain/discover/match';
import { DiscoverResultsScreen } from '~/screens/SearchTab/DiscoverResults';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useDiscoverStore } from '~/shared/store/discover';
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
    step: 3,
    products: ['egg', 'spinach'],
    positive: [],
    negative: [],
    timeLimitMin: 60,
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
  });

  it('C5 · сортування, the «Згенерувати» card on top, «×» leaves the flow', async () => {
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

    // The card stands before the first recipe.
    const order = screen
      .getAllByTestId(/^discover-(generate|result-ref-[a-z-]+)$/)
      .map(node => node.props.testID);
    expect(order[0]).toBe('discover-generate');
    expect(order.length).toBeGreaterThan(1);

    await fireEvent.press(screen.getByTestId('discover-results-close'));
    expect(track).toHaveBeenCalledWith('discover_results_closed');
    // C5 and the wizard under it; the choice stays, the next opening starts from step 1.
    expect(mockRouter.dismiss).toHaveBeenCalledWith(2);
    expect(useDiscoverStore.getState().step).toBe(1);
    expect(useDiscoverStore.getState().products).toEqual(['egg', 'spinach']);
  });

  it('C5 · nothing found offers «Послабити умови» back to step 2', async () => {
    setQuery({ positive: ['asian'] });
    await renderScreen();

    expect(await screen.findByTestId('discover-results-empty')).toBeTruthy();
    await fireEvent.press(screen.getByText('Послабити умови'));

    expect(track).toHaveBeenCalledWith('discover_relax_tapped');
    expect(useDiscoverStore.getState().step).toBe(2);
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
