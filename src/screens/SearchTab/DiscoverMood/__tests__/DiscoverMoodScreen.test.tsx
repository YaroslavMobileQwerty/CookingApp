import { fireEvent, render, screen } from '@testing-library/react-native';

import { DEFAULT_PANTRY, DEFAULT_TIME_LIMIT } from '~/domain/discover/match';
import { EMPTY_TASTES } from '~/domain/tastes/tastes';
import { DiscoverMoodScreen } from '~/screens/SearchTab/DiscoverMood';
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

const isChecked = (testID: string) =>
  screen.getByTestId(testID).props.accessibilityState?.checked === true;

describe('DiscoverMoodScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    usePreferencesStore.setState({ tastes: { ...EMPTY_TASTES, diet: ['vegetarian'] } });
    useDiscoverStore.setState({
      path: 'mood',
      pantry: [...DEFAULT_PANTRY],
      products: ['egg'],
      dishTypes: [],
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

  it('C3 · «Чого хочеться»: twelve dish tiles, several at once', async () => {
    await render(<DiscoverMoodScreen />);

    expect(screen.getByText('Під настрій і час')).toBeTruthy();
    expect(screen.getAllByTestId(/^discover-dish-/)).toHaveLength(12);

    await fireEvent.press(screen.getByTestId('discover-dish-soup'));
    await fireEvent.press(screen.getByTestId('discover-dish-salad'));

    expect(track).toHaveBeenCalledWith('discover_mood_toggled', {
      chip: 'tag_soup',
      polarity: 'positive',
      selected: true,
    });
    expect(isChecked('discover-dish-soup')).toBe(true);
    expect(useDiscoverStore.getState().dishTypes).toEqual(['soup', 'salad']);
  });

  it('C3 · «Яке» chips and the time segments', async () => {
    await render(<DiscoverMoodScreen />);

    await fireEvent.press(screen.getByTestId('discover-mood-quick'));
    expect(track).toHaveBeenCalledWith('discover_mood_toggled', {
      chip: 'quick',
      polarity: 'positive',
      selected: true,
    });

    await fireEvent.press(screen.getByText('15 хв'));
    expect(track).toHaveBeenCalledWith('discover_time_selected', { time_limit_min: 15 });
    expect(useDiscoverStore.getState().timeLimitMin).toBe(15);
  });

  it('C3 · «Кухня й інше» opens cuisine, difficulty and «Не хочеться» with A3 on', async () => {
    await render(<DiscoverMoodScreen />);

    expect(screen.queryByTestId('discover-mood-more-section')).toBeNull();
    await fireEvent.press(screen.getByTestId('discover-mood-more'));
    expect(screen.getByTestId('discover-mood-more-section')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('discover-cuisine-italian'));
    expect(track).toHaveBeenCalledWith('discover_mood_toggled', {
      chip: 'cuisine_italian',
      polarity: 'positive',
      selected: true,
    });
    await fireEvent.press(screen.getByTestId('discover-difficulty-easy'));
    expect(useDiscoverStore.getState().difficulties).toEqual(['easy']);

    // Vegetarian in A3: «без м'яса» is already on; turned off, it stays in view.
    expect(isChecked('discover-negative-noMeat')).toBe(true);
    await fireEvent.press(screen.getByTestId('discover-negative-noMeat'));
    expect(track).toHaveBeenCalledWith('discover_mood_toggled', {
      chip: 'noMeat',
      polarity: 'negative',
      selected: false,
    });
    expect(isChecked('discover-negative-noMeat')).toBe(false);

    // A second tap closes the section; the choice stays.
    await fireEvent.press(screen.getByTestId('discover-mood-more'));
    expect(screen.queryByTestId('discover-mood-more-section')).toBeNull();
    expect(useDiscoverStore.getState().cuisines).toEqual(['italian']);
  });

  it('C3 · «Підібрати» is on with nothing chosen and opens C5 of this path', async () => {
    await render(<DiscoverMoodScreen />);

    await fireEvent.press(screen.getByTestId('discover-dish-soup'));
    await fireEvent.press(screen.getByTestId('discover-submit'));

    // The ticked products stay for «Що є вдома» but ask nothing here.
    expect(track).toHaveBeenCalledWith('discover_submitted', {
      path: 'mood',
      products_count: 0,
      positive_count: 1,
      negative_count: 1,
      time_limit_min: DEFAULT_TIME_LIMIT,
      servings: 2,
    });
    expect(mockRouter.push).toHaveBeenCalledWith('/discover/results');
  });

  it('C3 · back returns to the entry; «×» closes the flow', async () => {
    await render(<DiscoverMoodScreen />);

    await fireEvent.press(screen.getByTestId('discover-mood-back'));
    expect(track).toHaveBeenCalledWith('nav_back_tapped', { screen: 'C3', method: 'button' });
    expect(mockRouter.back).toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('discover-mood-close'));
    expect(track).toHaveBeenCalledWith('discover_wizard_closed', { at: 'mood' });
    expect(mockRouter.dismiss).toHaveBeenCalledWith(2);
  });
});
