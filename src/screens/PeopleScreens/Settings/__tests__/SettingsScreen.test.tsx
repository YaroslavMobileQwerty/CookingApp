import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { EMPTY_TASTES } from '~/domain/tastes/tastes';
import { SettingsScreen } from '~/screens/PeopleScreens/Settings';
import { getAccountDetails, signOut } from '~/shared/api/auth';
import { FEATURES } from '~/shared/config/features';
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
let mockParams: { section?: string } = {};
const mockRedirect = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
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
  // Set by the tests of what waits for the community.
  let community: { restore: () => void } | undefined;

  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  afterEach(() => {
    community?.restore();
    community = undefined;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
    usePreferencesStore.setState({ tastes: { ...EMPTY_TASTES, diet: ['vegan'] } });
    jest
      .mocked(getAccountDetails)
      .mockResolvedValue({ email: 'cook@example.com', methods: ['apple', 'google'] });
    jest.mocked(openAppSettings).mockResolvedValue();
    useNetworkStore.setState({ isOnline: true });
    jest.mocked(getCommunitySettings).mockResolvedValue({
      notifyComments: true,
      notifyFriends: true,
      newRecipeVisibility: 'public',
    });
    jest.mocked(updateCommunitySettings).mockResolvedValue();
    jest
      .mocked(listBlocked)
      .mockResolvedValue([
        { id: 'b1', name: 'Марія', avatarPath: null, reportedRecipeTitle: null },
      ]);
    jest.mocked(unblockUser).mockResolvedValue();
    jest.mocked(deleteAccount).mockResolvedValue();
    jest
      .mocked(getNotificationsPermission)
      .mockResolvedValue({ status: 'granted', canAskAgain: true });
  });

  it('I5 · an unknown section, or «Заблоковані» for a guest, goes back to I1', async () => {
    await renderScreen();
    expect(mockRedirect).toHaveBeenCalledWith('/profile');

    mockRedirect.mockClear();
    mockParams = { section: 'blocked' };
    await renderScreen();
    expect(mockRedirect).toHaveBeenCalledWith('/profile');
  });

  it("I5 · a guest's «Акаунт»: sign in, or «Видалити мої дані»", async () => {
    mockParams = { section: 'account' };
    await renderScreen();

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.queryByTestId('settings-sign-out')).toBeNull();
    expect(screen.getByTestId('settings-sign-in')).toBeTruthy();
    await fireEvent.press(screen.getByText('Видалити мої дані'));

    expect(track).toHaveBeenCalledWith('account_deletion_opened');
    expect(mockRouter.push).toHaveBeenCalledWith('/settings/delete-account');
  });

  it('I5 · a guest deletes their data the same way and starts over at A1', async () => {
    mockParams = { section: 'delete-account' };
    jest.mocked(signOut).mockResolvedValue({ id: 'u2', isAnonymous: true });
    await renderScreen();

    expect(screen.getByText('Видалити мої дані')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('settings-delete-word'), 'видалити');
    await fireEvent.press(screen.getByTestId('settings-delete-confirm'));

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/welcome'));
    expect(deleteAccount).toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith('account_deleted');
  });

  it('I5 · «Акаунт» shows the email and the linked sign-ins', async () => {
    signIn();
    mockParams = { section: 'account' };
    await renderScreen();

    await waitFor(() => expect(screen.getByText('cook@example.com')).toBeTruthy());
    expect(screen.getByText('Apple, Google')).toBeTruthy();
    // «Нові рецепти бачать» waits for the community; «Заблоковані» does not (a block from I6).
    expect(screen.queryByTestId('settings-visibility')).toBeNull();
    await fireEvent.press(screen.getByTestId('settings-blocked'));

    expect(track).toHaveBeenCalledWith('settings_section_opened', { section: 'blocked' });
    expect(mockRouter.push).toHaveBeenCalledWith('/settings/blocked');
  });

  it('I5 · «Таймери» keeps the timer switches', async () => {
    mockParams = { section: 'cooking' };
    await renderScreen();

    await fireEvent.press(screen.getByRole('switch', { name: 'Вібрація' }));

    expect(usePreferencesStore.getState().cooking.vibration).toBe(false);
    expect(track).toHaveBeenCalledWith('setting_changed', { key: 'vibration', value: 'off' });
  });

  it('I5 · «Одиниці» switches the unit system and keeps the other answers', async () => {
    mockParams = { section: 'general' };
    await renderScreen();

    await fireEvent.press(screen.getByTestId('settings-units-imperial'));

    expect(usePreferencesStore.getState().tastes).toMatchObject({
      units: 'imperial',
      diet: ['vegan'],
    });
    expect(track).toHaveBeenCalledWith('setting_changed', { key: 'units', value: 'imperial' });
  });

  it('I5 · «Мова» opens the language sheet; a pick switches the copy at once and stays', async () => {
    mockParams = { section: 'general' };
    await renderScreen();

    await fireEvent.press(screen.getByTestId('settings-language'));
    expect(screen.getByTestId('language-sheet')).toBeTruthy();
    expect(openAppSettings).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('language-de'));

    expect(i18n.language).toBe('de');
    expect(usePreferencesStore.getState().language).toBe('de');
    expect(track).toHaveBeenCalledWith('setting_changed', { key: 'language', value: 'de' });
    expect(screen.getAllByText('Sprache').length).toBeGreaterThan(0);
    await i18n.changeLanguage('uk');
  });

  it('I5 · «Мова» · picking the current language changes nothing', async () => {
    mockParams = { section: 'general' };
    await renderScreen();

    await fireEvent.press(screen.getByTestId('settings-language'));
    await fireEvent.press(screen.getByTestId('language-uk'));

    expect(track).not.toHaveBeenCalledWith(
      'setting_changed',
      expect.objectContaining({ key: 'language' }),
    );
  });

  it('I5 · «Вийти» asks, then starts a new empty account and opens A4', async () => {
    signIn();
    mockParams = { section: 'account' };
    jest.mocked(signOut).mockResolvedValue({ id: 'u2', isAnonymous: true });
    await renderScreen();
    await waitFor(() => expect(screen.getByText('Apple, Google')).toBeTruthy());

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

  it('I5 · «Сповіщення» without the community: the timers switch only', async () => {
    signIn();
    mockParams = { section: 'notifications' };
    await renderScreen();

    expect(screen.getByRole('switch', { name: 'Таймери й нагадування' })).toBeTruthy();
    expect(screen.queryByRole('switch', { name: 'Коментарі й питання' })).toBeNull();
    expect(screen.queryByRole('switch', { name: 'Друзі' })).toBeNull();
  });

  it('I5 · the notification switches: timers on the device, comments on the server', async () => {
    community = jest.replaceProperty(FEATURES, 'community', true);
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
    community = jest.replaceProperty(FEATURES, 'community', true);
    signIn();
    mockParams = { section: 'account' };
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

  it('I5 · «Заблоковані» without the community names the reported recipe', async () => {
    jest.mocked(listBlocked).mockResolvedValue([
      { id: 'b1', name: 'Марія', avatarPath: null, reportedRecipeTitle: 'Борщ' },
      { id: 'b2', name: 'Олег', avatarPath: null, reportedRecipeTitle: null },
    ]);
    signIn();
    mockParams = { section: 'blocked' };
    await renderScreen();

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(await screen.findByText('Заблоковано зі скарги на рецепт «Борщ»')).toBeTruthy();
    expect(screen.getByText('Олег')).toBeTruthy();
    expect(screen.getAllByText(/Заблоковано зі скарги/)).toHaveLength(1);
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
