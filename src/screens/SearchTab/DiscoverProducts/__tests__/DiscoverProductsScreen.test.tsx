import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { DEFAULT_PANTRY, DEFAULT_TIME_LIMIT, NO_LIMIT } from '~/domain/discover/match';
import { EMPTY_TASTES } from '~/domain/tastes/tastes';
import { DiscoverProductsScreen } from '~/screens/SearchTab/DiscoverProducts';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useDiscoverStore } from '~/shared/store/discover';
import { flushDelayedWrites } from '~/shared/store/persist';
import { usePreferencesStore } from '~/shared/store/preferences';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  dismiss: jest.fn(),
  canGoBack: jest.fn(() => true),
  canDismiss: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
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
      <DiscoverProductsScreen />
    </QueryClientProvider>,
  );
  await screen.findByTestId('discover-section-frequent');
};

describe('DiscoverProductsScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    usePreferencesStore.setState({ tastes: { ...EMPTY_TASTES, diet: ['vegetarian'] } });
    useDiscoverStore.setState({
      path: 'products',
      pantry: [...DEFAULT_PANTRY],
      products: [],
      dishTypes: ['soup'],
      moods: [],
      cuisines: [],
      difficulties: [],
      negative: null,
      timeLimitMin: DEFAULT_TIME_LIMIT,
      servings: 2,
      sort: 'match',
    });
  });

  afterEach(flushDelayedWrites);

  it('C3 · «Що є вдома»: the path over the title; «Підібрати · N» waits for a product', async () => {
    await renderScreen();

    expect(screen.getByText('З того, що є вдома')).toBeTruthy();
    expect(screen.getByText('Що є вдома?')).toBeTruthy();
    expect(screen.getByTestId('discover-submit').props.accessibilityState.disabled).toBe(true);
    // The pantry is not offered in the grid, and the photo has its own card on the entry.
    expect(screen.queryByTestId('discover-product-salt')).toBeNull();
    expect(screen.queryByTestId('discover-photo')).toBeNull();

    await fireEvent.press(screen.getAllByTestId('discover-product-egg')[0]!);

    expect(track).toHaveBeenCalledWith('discover_product_toggled', {
      product_id: 'egg',
      selected: true,
      source: 'grid',
    });
    expect(screen.getByText('Підібрати · 1')).toBeTruthy();
  });

  it('C3 · «Підібрати · N» opens C5 with the products and the A3 restrictions, no time limit', async () => {
    useDiscoverStore.setState({ products: ['egg', 'milk'] });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('discover-submit'));

    // The «Чого хочеться» choice stays but asks nothing on this path.
    expect(track).toHaveBeenCalledWith('discover_submitted', {
      path: 'products',
      products_count: 2,
      positive_count: 0,
      negative_count: 1,
      time_limit_min: NO_LIMIT,
      servings: 2,
    });
    expect(mockRouter.push).toHaveBeenCalledWith('/discover/results');
  });

  it('C3 · пошук продукту filters the grid; a pick from it says so', async () => {
    await renderScreen();

    await fireEvent.changeText(screen.getByTestId('discover-product-search'), 'гречк');

    expect(screen.queryByTestId('discover-section-frequent')).toBeNull();
    await fireEvent.press(screen.getByTestId('discover-product-buckwheat'));
    expect(track).toHaveBeenCalledWith('discover_product_toggled', {
      product_id: 'buckwheat',
      selected: true,
      source: 'search',
    });
    expect(useDiscoverStore.getState().products).toEqual(['buckwheat']);
  });

  it('C3 · «Завжди є вдома — Змінити» edits the kept set', async () => {
    await renderScreen();

    expect(screen.getByTestId('discover-pantry-summary')).toHaveTextContent(
      'Сіль, Соняшникова олія, Борошно',
    );
    await fireEvent.press(screen.getByTestId('discover-pantry-toggle'));
    await fireEvent.press(screen.getByTestId('discover-pantry-salt'));

    expect(track).toHaveBeenCalledWith('pantry_item_toggled', {
      product_id: 'salt',
      selected: false,
    });
    expect(useDiscoverStore.getState().pantry).not.toContain('salt');
  });

  it('C3 · категорія scrolls the grid and is tracked', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('discover-category-dairyEggs'));

    expect(track).toHaveBeenCalledWith('discover_category_tapped', { category: 'dairyEggs' });
  });

  it('C3 · back returns to the entry; «×» closes the flow with the choice kept', async () => {
    useDiscoverStore.setState({ products: ['egg'] });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('discover-products-back'));
    expect(track).toHaveBeenCalledWith('nav_back_tapped', { screen: 'C3', method: 'button' });
    expect(mockRouter.back).toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('discover-products-close'));
    expect(track).toHaveBeenCalledWith('discover_wizard_closed', { at: 'products' });
    expect(mockRouter.dismiss).toHaveBeenCalledWith(2);
    expect(useDiscoverStore.getState().products).toEqual(['egg']);
  });
});
