import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { EMPTY_TASTES } from '~/domain/tastes/tastes';
import { SettingsScreen } from '~/screens/PeopleScreens/Settings';
import { getAccountDetails, signOut } from '~/shared/api/auth';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import {
  deleteAccount,
  getCommunitySettings,
  listBlocked,
  unblockUser,
  updateCommunitySettings,
} from '~/shared/api/people';
import {
  getNotificationsPermission,
  openAppSettings,
  requestNotificationsPermission,
} from '~/shared/services/notifications';
import { useNetworkStore } from '~/shared/store/network';
import { useAuthStore } from '~/shared/store/auth';
import { usePreferencesStore } from '~/shared/store/preferences';

const mockRouter = { push: jest.fn(), back: jest.fn(), dismissAll: jest.fn(), replace: jest.fn() };
let mockParams: { section?: string; saved?: string } = {};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (effect: () => void) => {
    const { useEffect } = jest.requireActual('react');
    useEffect(effect, [effect]);
  },
}));
jest.mock('~/shared/api/people', () => ({
  ...jest.requireActual('~/shared/api/people'),
  getCommunitySettings: jest.fn(),
  updateCommunitySettings: jest.fn(),
  listBlocked: jest.fn(),
  unblockUser: jest.fn(),
  deleteAccount: jest.fn(),
  avatarUrl: jest.fn(),
}));
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'uk', measurementSystem: 'metric' }],
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/api/auth', () => ({
  getAccountDetails: jest.fn(),
  signOut: jest.fn(),
}));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
  setAnalyticsContext: jest.fn(),
}));
jest.mock('~/shared/services/notifications', () => ({
  openAppSettings: jest.fn(),
  getNotificationsPermission: jest.fn(),
  requestNotificationsPermission: jest.fn(),
}));

const NO_GC = { gcTime: Infinity };

const renderScreen = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: NO_GC, mutations: NO_GC } })}
    >
      <SettingsScreen />
    </QueryClientProvider>,
  );

const signIn = () =>
  useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });

describe('SettingsScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
    usePreferencesStore.setState({ tastes: { ...EMPTY_TASTES, diet: ['vegan'] } });
    jest
      .mocked(getAccountDetails)
      .mockResolvedValue({ email: 'cook@example.com', methods: ['google', 'email'] });
    jest.mocked(openAppSettings).mockResolvedValue();
    useNetworkStore.setState({ isOnline: true });
    jest.mocked(getCommunitySettings).mockResolvedValue({
      notifyComments: true,
      notifyFriends: true,
      newRecipeVisibility: 'public',
    });
    jest.mocked(updateCommunitySettings).mockResolvedValue();
    jest.mocked(listBlocked).mockResolvedValue([{ id: 'b1', name: 'Марія', avatarPath: null }]);
    jest.mocked(unblockUser).mockResolvedValue();
    jest.mocked(deleteAccount).mockResolvedValue();
    jest
      .mocked(getNotificationsPermission)
      .mockResolvedValue({ status: 'granted', canAskAgain: true });
  });

  it('I5 · «Акаунт» opens the account subscreen and shows the email', async () => {
    signIn();
    await renderScreen();

    await waitFor(() => expect(screen.getByText('cook@example.com')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('settings-account'));

    expect(track).toHaveBeenCalledWith('settings_section_opened', { section: 'account' });
    expect(mockRouter.push).toHaveBeenCalledWith('/settings/account');
  });

  it('I5 · a guest signs in from «Акаунт»', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('settings-account'));

    expect(mockRouter.push).toHaveBeenCalledWith('/sign-in');
  });

  it('I5 · «Смаки та обладнання» opens A3 in edit mode', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('settings-tastes'));

    expect(track).toHaveBeenCalledWith('settings_section_opened', { section: 'tastes' });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/tastes',
      params: { mode: 'edit' },
    });
  });

  it('I5 · «Одиниці» switches the unit system and keeps the other answers', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('settings-units-imperial'));

    expect(usePreferencesStore.getState().tastes).toMatchObject({
      units: 'imperial',
      diet: ['vegan'],
    });
    expect(track).toHaveBeenCalledWith('setting_changed', { key: 'units', value: 'imperial' });
  });

  it('I5 · «Мова» opens the system settings of the app', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('settings-language'));

    expect(openAppSettings).toHaveBeenCalledTimes(1);
  });

  it('A3 · back from a save, I5 says «Збережено»', async () => {
    mockParams = { saved: '1' };
    await renderScreen();

    expect(screen.getByText('Збережено')).toBeTruthy();
  });

  it('I5 · «Вийти» asks, then starts a new empty account and opens A4', async () => {
    signIn();
    mockParams = { section: 'account' };
    jest.mocked(signOut).mockResolvedValue({ id: 'u2', isAnonymous: true });
    await renderScreen();
    await waitFor(() => expect(screen.getByText('Google, Пошта')).toBeTruthy());

    await fireEvent.press(screen.getByTestId('settings-sign-out'));
    await fireEvent.press(screen.getByTestId('sign-out-confirm'));

    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/sign-in'));
    expect(mockRouter.dismissAll).toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith('signed_out');
    expect(useAuthStore.getState().user).toEqual({ id: 'u2', isAnonymous: true });
    expect(usePreferencesStore.getState().tastes).toEqual(EMPTY_TASTES);
  });

  it('I5 · a failed sign-out keeps the account and says so', async () => {
    signIn();
    mockParams = { section: 'account' };
    jest.mocked(signOut).mockRejectedValue(new Error('offline'));
    await renderScreen();

    await fireEvent.press(screen.getByTestId('settings-sign-out'));
    await fireEvent.press(screen.getByTestId('sign-out-confirm'));

    await waitFor(() => expect(screen.getByText('Не вдалося вийти. Спробуй ще раз.')).toBeTruthy());
    expect(track).not.toHaveBeenCalledWith('signed_out');
    expect(useAuthStore.getState().user?.isAnonymous).toBe(false);
  });

  it('I5 · «Сповіщення» opens the subscreen', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('settings-notifications'));

    expect(track).toHaveBeenCalledWith('settings_section_opened', { section: 'notifications' });
    expect(mockRouter.push).toHaveBeenCalledWith('/settings/notifications');
  });

  it('I5 · the notification switches: timers on the device, comments on the server', async () => {
    signIn();
    mockParams = { section: 'notifications' };
    await renderScreen();

    await fireEvent.press(screen.getByRole('switch', { name: 'Таймери й нагадування' }));
    expect(usePreferencesStore.getState().cooking.timerNotifications).toBe(false);
    expect(track).toHaveBeenCalledWith('setting_changed', {
      key: 'timer_notifications',
      value: 'off',
    });

    await fireEvent.press(await screen.findByRole('switch', { name: 'Коментарі й питання' }));
    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('setting_changed', {
        key: 'notify_comments',
        value: 'off',
      }),
    );
    expect(updateCommunitySettings).toHaveBeenCalledWith({ notifyComments: false });
  });

  it('I5 · without the system permission, «Увімкнути» asks for it', async () => {
    mockParams = { section: 'notifications' };
    jest
      .mocked(getNotificationsPermission)
      .mockResolvedValue({ status: 'undetermined', canAskAgain: true });
    jest.mocked(requestNotificationsPermission).mockResolvedValue('granted');
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('settings-notifications-enable'));

    await waitFor(() => expect(requestNotificationsPermission).toHaveBeenCalled());
    expect(track).toHaveBeenCalledWith('notifications_settings_opened', { source: 'settings' });
  });

  it('I5 · «Нові рецепти бачать» saves the choice', async () => {
    signIn();
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('settings-visibility-private'));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('setting_changed', {
        key: 'new_recipe_visibility',
        value: 'private',
      }),
    );
    expect(updateCommunitySettings).toHaveBeenCalledWith({ newRecipeVisibility: 'private' });
  });

  it('I5 · a guest has no visibility or blocked rows', async () => {
    await renderScreen();

    expect(screen.queryByTestId('settings-visibility')).toBeNull();
    expect(screen.queryByTestId('settings-blocked')).toBeNull();
  });

  it('I5 · «Розблокувати» lifts the block at once', async () => {
    signIn();
    mockParams = { section: 'blocked' };
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('settings-unblock-b1'));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('user_unblocked', { target_user_id: 'b1' }),
    );
    expect(unblockUser).toHaveBeenCalledWith('b1');
  });

  it('I5 · «Видалити акаунт» opens the explanation', async () => {
    signIn();
    mockParams = { section: 'account' };
    await renderScreen();

    await fireEvent.press(screen.getByTestId('settings-delete-account'));

    expect(track).toHaveBeenCalledWith('account_deletion_opened');
    expect(mockRouter.push).toHaveBeenCalledWith('/settings/delete-account');
  });

  it('I5 · «Видалити назавжди» needs the word, then deletes and goes to A1', async () => {
    signIn();
    mockParams = { section: 'delete-account' };
    jest.mocked(signOut).mockResolvedValue({ id: 'u2', isAnonymous: true });
    await renderScreen();

    expect(screen.getByTestId('settings-delete-confirm')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('settings-delete-word'), 'видалити');
    await fireEvent.press(screen.getByTestId('settings-delete-confirm'));

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/welcome'));
    expect(deleteAccount).toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith('account_deleted');
  });
});
