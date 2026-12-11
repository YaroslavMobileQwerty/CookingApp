import { fireEvent, render, screen } from '@testing-library/react-native';

import { DiscoverEntryScreen } from '~/screens/SearchTab/DiscoverEntry';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useDiscoverStore } from '~/shared/store/discover';
import { useSubscriptionStore } from '~/shared/store/subscription';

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
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

describe('DiscoverEntryScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useDiscoverStore.setState({ path: 'products' });
  });

  it('C3 · вхід: three paths, «Що є вдома» opens its screen', async () => {
    await render(<DiscoverEntryScreen />);

    expect(screen.getByText('Як підібрати рецепт?')).toBeTruthy();
    expect(screen.getAllByText('Почати')).toHaveLength(3);

    await fireEvent.press(screen.getByTestId('discover-path-products'));
    expect(track).toHaveBeenCalledWith('discover_path_selected', { path: 'products' });
    expect(mockRouter.push).toHaveBeenCalledWith('/discover/products');
  });

  it('C3 · вхід: «Під настрій і час» opens «Чого хочеться»', async () => {
    await render(<DiscoverEntryScreen />);

    await fireEvent.press(screen.getByTestId('discover-path-mood'));
    expect(track).toHaveBeenCalledWith('discover_path_selected', { path: 'mood' });
    expect(useDiscoverStore.getState().path).toBe('mood');
    expect(mockRouter.push).toHaveBeenCalledWith('/discover/mood');
  });

  it('C3 · вхід: the photo opens C4 for a subscriber, J1 without the subscription', async () => {
    useSubscriptionStore.setState({ activeUntil: Date.now() + 24 * 60 * 60 * 1000 });
    await render(<DiscoverEntryScreen />);

    await fireEvent.press(screen.getByTestId('discover-path-photo'));
    expect(track).toHaveBeenCalledWith('discover_path_selected', { path: 'photo' });
    expect(track).toHaveBeenCalledWith('discover_photo_opened');
    expect(mockRouter.push).toHaveBeenCalledWith('/discover/photo');

    jest.clearAllMocks();
    useSubscriptionStore.setState({ activeUntil: null });
    await fireEvent.press(screen.getByTestId('discover-path-photo'));
    expect(track).not.toHaveBeenCalledWith('discover_photo_opened');
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'ai_feature' },
    });
  });

  it('C3 · вхід: back leaves «Не знаю, що хочу»', async () => {
    await render(<DiscoverEntryScreen />);

    await fireEvent.press(screen.getByTestId('discover-entry-back'));
    expect(track).toHaveBeenCalledWith('discover_wizard_closed', { at: 'entry' });
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
