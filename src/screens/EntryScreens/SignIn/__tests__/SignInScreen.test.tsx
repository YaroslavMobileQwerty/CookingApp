import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SignInScreen } from '~/screens/EntryScreens/SignIn';
import {
  AuthCancelledError,
  linkWithProvider,
  sendEmailCode,
  verifyEmailCode,
} from '~/shared/api/auth';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { usePreferencesStore } from '~/shared/store/preferences';

const mockRouter = { back: jest.fn(), dismissTo: jest.fn() };

jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('~/shared/api/client', () => ({ getSupabase: () => null }));
jest.mock('~/shared/api/auth', () => ({
  ...jest.requireActual('~/shared/api/auth'),
  linkWithProvider: jest.fn(),
  sendEmailCode: jest.fn(),
  verifyEmailCode: jest.fn(),
}));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  setAnalyticsContext: jest.fn(),
}));

const LINKED = { user: { id: 'u1', isAnonymous: false }, isNewUser: true };

// No garbage-collection timers, so Jest can exit once the tests are done.
const NO_GC = { gcTime: Infinity };

const renderScreen = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: NO_GC, mutations: NO_GC } })}
    >
      <SignInScreen />
    </QueryClientProvider>,
  );

const openCodeStage = async () => {
  jest.mocked(sendEmailCode).mockResolvedValue();
  await fireEvent.press(screen.getByTestId('sign-in-email'));
  await fireEvent.changeText(screen.getByTestId('sign-in-email-input'), 'cook@example.com');
  await fireEvent.press(screen.getByTestId('sign-in-send-code'));
  await waitFor(() => expect(screen.getByTestId('sign-in-code-input')).toBeTruthy());
};

describe('SignInScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    usePreferencesStore.setState({ hasPassedOnboarding: false });
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
  });

  it('A4 · «Продовжити з Google» links the account and opens B1', async () => {
    jest.mocked(linkWithProvider).mockResolvedValue(LINKED);
    await renderScreen();

    await fireEvent.press(screen.getByTestId('sign-in-google'));

    await waitFor(() => expect(mockRouter.dismissTo).toHaveBeenCalledWith('/'));
    expect(track).toHaveBeenCalledWith('auth_method_tapped', { method: 'google' });
    expect(track).toHaveBeenCalledWith('auth_succeeded', { method: 'google', is_new_user: true });
    expect(useAuthStore.getState().user).toEqual({ id: 'u1', isAnonymous: false });
    expect(usePreferencesStore.getState().hasPassedOnboarding).toBe(true);
  });

  it('A4 · closing the system window leaves the screen as it was', async () => {
    jest.mocked(linkWithProvider).mockRejectedValue(new AuthCancelledError());
    await renderScreen();

    await fireEvent.press(screen.getByTestId('sign-in-apple'));

    await waitFor(() => expect(track).toHaveBeenCalledWith('auth_cancelled', { method: 'apple' }));
    expect(screen.queryByTestId('sign-in-failed')).toBeNull();
    expect(mockRouter.dismissTo).not.toHaveBeenCalled();
  });

  it('A4 · a failed sign-in shows a toast with «Спробувати ще»', async () => {
    jest
      .mocked(linkWithProvider)
      .mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'network' }));
    await renderScreen();

    await fireEvent.press(screen.getByTestId('sign-in-google'));

    await waitFor(() => expect(screen.getByTestId('sign-in-failed')).toBeTruthy());
    expect(track).toHaveBeenCalledWith('auth_failed', { method: 'google', error_code: 'network' });

    jest.mocked(linkWithProvider).mockResolvedValue(LINKED);
    await fireEvent.press(screen.getByText('Спробувати ще'));
    await waitFor(() => expect(mockRouter.dismissTo).toHaveBeenCalledWith('/'));
  });

  it('A4 · «Надіслати код» stays off until the email is valid; a bad format shows under the field', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('sign-in-email'));

    await fireEvent.changeText(screen.getByTestId('sign-in-email-input'), 'cook@example');
    await fireEvent(screen.getByTestId('sign-in-email-input'), 'blur');

    expect(screen.getByText('Перевір адресу пошти')).toBeTruthy();
    expect(screen.getByTestId('sign-in-send-code').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    expect(track).toHaveBeenCalledWith('auth_method_tapped', { method: 'email' });
  });

  it('A4 · a wrong code clears the field and says so; the right one signs in', async () => {
    await renderScreen();
    await openCodeStage();
    expect(track).toHaveBeenCalledWith('auth_email_submitted');
    expect(screen.getByText('Надіслати ще раз через 60 с')).toBeTruthy();

    jest.mocked(verifyEmailCode).mockResolvedValueOnce(null);
    await fireEvent.changeText(screen.getByTestId('sign-in-code-input'), '000000');
    await waitFor(() => expect(screen.getByText('Код не підійшов')).toBeTruthy());
    expect(track).toHaveBeenCalledWith('auth_code_submitted', { is_valid: false });
    expect(screen.getByTestId('sign-in-code-input').props.value).toBe('');

    jest.mocked(verifyEmailCode).mockResolvedValueOnce(LINKED);
    await fireEvent.changeText(screen.getByTestId('sign-in-code-input'), '123456');
    await waitFor(() => expect(mockRouter.dismissTo).toHaveBeenCalledWith('/'));
    expect(track).toHaveBeenCalledWith('auth_code_submitted', { is_valid: true });
    expect(track).toHaveBeenCalledWith('auth_succeeded', { method: 'email', is_new_user: true });
  });

  it('A4 · «Змінити пошту» goes back to the email field', async () => {
    await renderScreen();
    await openCodeStage();

    await fireEvent.press(screen.getByTestId('sign-in-change-email'));

    expect(screen.getByTestId('sign-in-email-input')).toBeTruthy();
  });

  it('A4 · «Продовжити без акаунта» opens B1 as a guest', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('sign-in-skip'));

    expect(track).toHaveBeenCalledWith('auth_skipped');
    expect(mockRouter.dismissTo).toHaveBeenCalledWith('/');
    expect(useAuthStore.getState().user?.isAnonymous).toBe(true);
  });

  it('A4 · «Умови» and «Конфіденційність» report which document', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('sign-in-terms'));
    await fireEvent.press(screen.getByTestId('sign-in-privacy'));

    expect(track).toHaveBeenCalledWith('legal_link_opened', { doc: 'terms' });
    expect(track).toHaveBeenCalledWith('legal_link_opened', { doc: 'privacy' });
  });
});
