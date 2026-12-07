import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { linkWithProvider } from '~/shared/api/auth';
import i18n from '~/shared/i18n';
import { useAuthStore } from '~/shared/store/auth';
import { AuthGateSheet } from '~/widgets/AuthGateSheet';

jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/api/client', () => ({ getSupabase: () => null }));
jest.mock('~/shared/api/auth', () => ({
  ...jest.requireActual('~/shared/api/auth'),
  linkWithProvider: jest.fn(),
}));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
  setAnalyticsContext: jest.fn(),
}));

const NO_GC = { gcTime: Infinity };

const renderSheet = () => {
  const onSucceeded = jest.fn();
  const onDismiss = jest.fn();
  const onTrack = jest.fn();
  const result = render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: NO_GC, mutations: NO_GC } })}
    >
      <AuthGateSheet
        isOpen
        reason="Щоб коментувати, увійди"
        onSucceeded={onSucceeded}
        onDismiss={onDismiss}
        onTrack={onTrack}
      />
    </QueryClientProvider>,
  );
  return { result, onSucceeded, onDismiss, onTrack };
};

describe('AuthGateSheet', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
  });

  it('A4 as a sheet · the reason is the title, without «Продовжити без акаунта»', async () => {
    const { result } = renderSheet();
    await result;

    expect(screen.getByText('Щоб коментувати, увійди')).toBeTruthy();
    expect(screen.queryByTestId('sign-in-skip')).toBeNull();
    expect(screen.getByTestId('sign-in-google')).toBeTruthy();
  });

  it('A4 as a sheet · signing in reports through onTrack and hands back to the caller', async () => {
    jest
      .mocked(linkWithProvider)
      .mockResolvedValue({ user: { id: 'u1', isAnonymous: false }, isNewUser: false });
    const { result, onSucceeded, onTrack } = renderSheet();
    await result;

    await fireEvent.press(screen.getByTestId('sign-in-google'));

    await waitFor(() => expect(onSucceeded).toHaveBeenCalledTimes(1));
    expect(onTrack).toHaveBeenCalledWith('auth_method_tapped', { method: 'google' });
    expect(onTrack).toHaveBeenCalledWith('auth_succeeded', {
      method: 'google',
      is_new_user: false,
    });
  });

  it('A4 as a sheet · «×» dismisses without signing in', async () => {
    const { result, onDismiss, onSucceeded } = renderSheet();
    await result;

    await fireEvent.press(screen.getByRole('button', { name: 'Закрити' }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onSucceeded).not.toHaveBeenCalled();
  });
});
