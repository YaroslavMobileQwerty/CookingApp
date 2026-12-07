import { fireEvent, render, screen } from '@testing-library/react-native';

import { OnboardingScreen } from '~/screens/EntryScreens/Onboarding';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { usePreferencesStore } from '~/shared/store/preferences';

const mockPush = jest.fn();
const mockSetOptions = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useNavigation: () => ({ setOptions: mockSetOptions }),
  useFocusEffect: (effect: () => void | (() => void)) => {
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(effect, [effect]);
  },
}));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

const WIDTH = 750;

const swipeTo = async (index: number) => {
  await fireEvent(screen.getByTestId('onboarding-pager'), 'momentumScrollEnd', {
    nativeEvent: { contentOffset: { x: index * WIDTH, y: 0 } },
  });
};

describe('OnboardingScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    usePreferencesStore.setState({ hasPassedOnboarding: false });
  });

  it('shows three slides with progress dots', async () => {
    await render(<OnboardingScreen />);

    expect(screen.getByText('Процеси йдуть паралельно')).toBeTruthy();
    expect(screen.getByText('Рецепт під себе')).toBeTruthy();
    expect(screen.getByText('Підкажемо, що приготувати')).toBeTruthy();
    expect(screen.getByLabelText('Слайд 1 з 3')).toBeTruthy();
  });

  it('A2 · «Далі» moves to the next slide; on the last it reads «Почати»', async () => {
    await render(<OnboardingScreen />);

    await fireEvent.press(screen.getByTestId('onboarding-next'));
    await fireEvent.press(screen.getByTestId('onboarding-next'));

    expect(track).toHaveBeenCalledWith('onboarding_slide_viewed', { index: 1, method: 'button' });
    expect(track).toHaveBeenCalledWith('onboarding_slide_viewed', { index: 2, method: 'button' });
    expect(screen.getByLabelText('Слайд 3 з 3')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Почати' })).toBeTruthy();
  });

  it('A2 · a swipe reports the slide it landed on', async () => {
    await render(<OnboardingScreen />);

    await swipeTo(1);

    expect(track).toHaveBeenCalledWith('onboarding_slide_viewed', { index: 1, method: 'swipe' });
    expect(mockSetOptions).toHaveBeenLastCalledWith({ gestureEnabled: false });
  });

  it('A2 · «Почати» on the last slide marks onboarding passed and opens A3', async () => {
    await render(<OnboardingScreen />);
    await swipeTo(2);

    await fireEvent.press(screen.getByTestId('onboarding-next'));

    expect(track).toHaveBeenCalledWith('onboarding_completed');
    expect(usePreferencesStore.getState().hasPassedOnboarding).toBe(true);
    expect(mockPush).toHaveBeenCalledWith('/tastes');
  });

  it('A2 · «Пропустити» marks onboarding passed at the current slide and opens A3', async () => {
    await render(<OnboardingScreen />);
    await swipeTo(1);

    await fireEvent.press(screen.getByTestId('onboarding-skip'));

    expect(track).toHaveBeenCalledWith('onboarding_skipped', { at_index: 1 });
    expect(usePreferencesStore.getState().hasPassedOnboarding).toBe(true);
    expect(mockPush).toHaveBeenCalledWith('/tastes');
  });
});
