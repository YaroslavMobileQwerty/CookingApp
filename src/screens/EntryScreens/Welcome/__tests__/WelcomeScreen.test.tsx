import { fireEvent, render, screen } from '@testing-library/react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { WelcomeScreen } from '~/screens/EntryScreens/Welcome';
import { track } from '~/shared/services/analytics';

const mockPush = jest.fn();
const mockPlayer = { play: jest.fn(), pause: jest.fn(), loop: false, muted: false };

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: (effect: () => void | (() => void)) => {
    const { useEffect: useMountEffect } = jest.requireActual<typeof import('react')>('react');
    useMountEffect(effect, [effect]);
  },
}));
jest.mock('expo-video', () => ({
  useVideoPlayer: (_source: unknown, setup: (player: typeof mockPlayer) => void) => {
    setup(mockPlayer);
    return mockPlayer;
  },
  VideoView: () => null,
}));
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated/mock'),
  useReducedMotion: jest.fn(() => false),
}));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

describe('WelcomeScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('plays the muted video on a loop while focused', async () => {
    await render(<WelcomeScreen />);

    expect(mockPlayer).toMatchObject({ loop: true, muted: true });
    expect(mockPlayer.play).toHaveBeenCalled();
  });

  it('keeps the first frame still under Reduce Motion', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);

    await render(<WelcomeScreen />);

    expect(mockPlayer.play).not.toHaveBeenCalled();
    expect(mockPlayer.pause).toHaveBeenCalled();
    jest.mocked(useReducedMotion).mockReturnValue(false);
  });

  it('A1 · «Почати» opens onboarding', async () => {
    await render(<WelcomeScreen />);

    await fireEvent.press(screen.getByTestId('welcome-start'));

    expect(track).toHaveBeenCalledWith('welcome_start_tapped');
    expect(mockPush).toHaveBeenCalledWith('/onboarding');
  });

  it('A1 · «У мене вже є акаунт» opens sign-in', async () => {
    await render(<WelcomeScreen />);

    await fireEvent.press(screen.getByTestId('welcome-sign-in'));

    expect(track).toHaveBeenCalledWith('welcome_sign_in_tapped');
    expect(mockPush).toHaveBeenCalledWith('/sign-in');
  });
});
