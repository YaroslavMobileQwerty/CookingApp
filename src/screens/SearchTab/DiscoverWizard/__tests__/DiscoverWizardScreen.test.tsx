import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { DEFAULT_PANTRY, DEFAULT_TIME_LIMIT } from '~/domain/discover/match';
import { EMPTY_TASTES } from '~/domain/tastes/tastes';
import { DiscoverWizardScreen } from '~/screens/SearchTab/DiscoverWizard';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useDiscoverStore } from '~/shared/store/discover';
import { flushDelayedWrites } from '~/shared/store/persist';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useSubscriptionStore } from '~/shared/store/subscription';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useNavigation: () => ({ setOptions: jest.fn() }),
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
      <DiscoverWizardScreen />
    </QueryClientProvider>,
  );
  await screen.findByTestId('discover-section-frequent');
};

// Opens on a later step: waits for the recipes on the device instead of the product grid.
const renderScreen2 = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  await render(
    <QueryClientProvider client={client}>
      <DiscoverWizardScreen />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(client.isFetching()).toBe(0));
};

const isChecked = (testID: string) =>
  screen.getByTestId(testID).props.accessibilityState?.checked === true;

describe('DiscoverWizardScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    usePreferencesStore.setState({ tastes: { ...EMPTY_TASTES, diet: ['vegetarian'] } });
    useDiscoverStore.setState({
      pantry: [...DEFAULT_PANTRY],
      step: 1,
      products: [],
      positive: [],
      negative: null,
      timeLimitMin: DEFAULT_TIME_LIMIT,
      servings: 2,
      sort: 'match',
    });
  });

  afterEach(flushDelayedWrites);

  it('C3 · крок 1: «Далі» is on from the start; ticking a product counts it', async () => {
    await renderScreen();

    expect(screen.getByTestId('discover-next').props.accessibilityState.disabled).toBe(false);
    expect(screen.getByText('Далі')).toBeTruthy();
    expect(screen.queryByTestId('discover-skip')).toBeNull();
    // The pantry is not offered in the grid.
    expect(screen.queryByTestId('discover-product-salt')).toBeNull();

    await fireEvent.press(screen.getAllByTestId('discover-product-egg')[0]!);

    expect(track).toHaveBeenCalledWith('discover_product_toggled', {
      product_id: 'egg',
      selected: true,
      source: 'grid',
    });
    expect(screen.getByText('Далі (1)')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('discover-next'));
    expect(track).toHaveBeenCalledWith('discover_step_completed', { step: '1', selected_count: 1 });
    expect(useDiscoverStore.getState().step).toBe(2);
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

  it('C3 · «Далі» with no product, mood chips with A3 restrictions on, time, servings, «Підібрати»', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('discover-next'));
    expect(track).toHaveBeenCalledWith('discover_step_completed', { step: '1', selected_count: 0 });

    // Vegetarian in A3: «без м'яса» is already on.
    expect(isChecked('discover-mood-noMeat')).toBe(true);
    await fireEvent.press(screen.getByTestId('discover-mood-quick'));
    expect(track).toHaveBeenCalledWith('discover_mood_toggled', {
      chip: 'quick',
      polarity: 'positive',
      selected: true,
    });
    await fireEvent.press(screen.getByTestId('discover-mood-noMeat'));
    expect(track).toHaveBeenCalledWith('discover_mood_toggled', {
      chip: 'noMeat',
      polarity: 'negative',
      selected: false,
    });
    // Turned off, the A3 chip stays in view.
    expect(isChecked('discover-mood-noMeat')).toBe(false);
    await fireEvent.press(screen.getByTestId('discover-next'));
    expect(track).toHaveBeenCalledWith('discover_step_completed', { step: '2', selected_count: 1 });

    await fireEvent.press(screen.getByTestId('discover-time-15'));
    expect(track).toHaveBeenCalledWith('discover_time_selected', { time_limit_min: 15 });
    await fireEvent.press(screen.getByTestId('discover-servings-increase'));
    expect(track).toHaveBeenCalledWith('discover_servings_changed', { servings: 3 });

    await fireEvent.press(screen.getByTestId('discover-next'));
    expect(track).toHaveBeenCalledWith('discover_submitted', {
      products_count: 0,
      positive_count: 1,
      negative_count: 0,
      time_limit_min: 15,
      servings: 3,
    });
    expect(mockRouter.push).toHaveBeenCalledWith('/discover/results');
  });

  it('C3 · «Свій варіант»: typing offers the tags of the recipes; a tap adds the chip', async () => {
    useDiscoverStore.setState({ step: 2 });
    await renderScreen2();

    expect(screen.queryByTestId('discover-own-suggestions')).toBeNull();
    await fireEvent.changeText(screen.getByTestId('discover-own-field'), 'су');
    await fireEvent.press(await screen.findByTestId('discover-own-tag:soup'));

    expect(track).toHaveBeenCalledWith('discover_mood_toggled', {
      chip: 'tag_soup',
      polarity: 'positive',
      selected: true,
    });
    expect(useDiscoverStore.getState().positive).toEqual(['tag:soup']);
    expect(screen.getByTestId('discover-own-field').props.value).toBe('');
    expect(isChecked('discover-mood-tag:soup')).toBe(true);

    // A tag no recipe has.
    await fireEvent.changeText(screen.getByTestId('discover-own-field'), 'піца');
    expect(screen.getByTestId('discover-own-none')).toBeTruthy();

    // The added chip goes away with a tap.
    await fireEvent.press(screen.getByTestId('discover-mood-tag:soup'));
    expect(useDiscoverStore.getState().positive).toEqual([]);
    expect(screen.queryByTestId('discover-mood-tag:soup')).toBeNull();
  });

  it('C3 · back returns a step with the choice kept; «×» closes the wizard', async () => {
    useDiscoverStore.setState({ step: 2, products: ['egg'] });
    await render(
      <QueryClientProvider client={new QueryClient()}>
        <DiscoverWizardScreen />
      </QueryClientProvider>,
    );

    await fireEvent.press(screen.getByTestId('discover-back'));
    expect(track).toHaveBeenCalledWith('nav_back_tapped', { screen: 'C3', method: 'button' });
    expect(useDiscoverStore.getState().step).toBe(1);
    expect(await screen.findByText('Далі (1)')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('discover-close'));
    expect(track).toHaveBeenCalledWith('discover_wizard_closed', { at_step: 1 });
    expect(mockRouter.back).toHaveBeenCalled();
    expect(useDiscoverStore.getState().products).toEqual(['egg']);
  });

  it('C3 · «Сфотографувати» opens C4 for a subscriber, J1 without the subscription', async () => {
    useSubscriptionStore.setState({ activeUntil: Date.now() + 24 * 60 * 60 * 1000 });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('discover-photo'));
    expect(track).toHaveBeenCalledWith('discover_photo_opened');
    expect(mockRouter.push).toHaveBeenCalledWith('/discover/photo');

    jest.clearAllMocks();
    useSubscriptionStore.setState({ activeUntil: null });
    await fireEvent.press(screen.getByTestId('discover-photo'));
    expect(track).not.toHaveBeenCalledWith('discover_photo_opened');
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'ai_feature' },
    });
  });
});
