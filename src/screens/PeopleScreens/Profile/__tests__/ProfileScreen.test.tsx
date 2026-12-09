import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ProfileScreen } from '~/screens/PeopleScreens/Profile';
import { getAccountDetails } from '~/shared/api/auth';
import { countUnreadNotifications, getProfile } from '~/shared/api/people';
import { FEATURES } from '~/shared/config/features';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { isSubscriberNow } from '~/shared/services/purchases';
import { shareLink } from '~/shared/services/share';
import { useAuthStore } from '~/shared/store/auth';
import { useAuthGateStore } from '~/shared/store/authGate';
import { useToastStore } from '~/shared/store/toast';

const mockRouter = { push: jest.fn(), back: jest.fn() };

let mockParams: { saved?: string } = {};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'uk', measurementSystem: 'metric' }],
}));
jest.mock('~/shared/api/auth', () => ({ getAccountDetails: jest.fn() }));
jest.mock('~/shared/services/purchases', () => ({
  isSubscriberNow: jest.fn(),
  openSubscriptionManagement: jest.fn(),
}));
jest.mock('~/shared/api/people', () => ({
  ...jest.requireActual('~/shared/api/people'),
  getProfile: jest.fn(),
  countUnreadNotifications: jest.fn(),
  avatarUrl: jest.fn(),
}));
jest.mock('~/shared/services/share', () => ({
  profileLink: (id: string) => `cookingapp://user/${id}`,
  shareLink: jest.fn(),
}));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

const NO_GC = { gcTime: Infinity };

const renderScreen = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: NO_GC } })}>
      <ProfileScreen />
    </QueryClientProvider>,
  );

const signIn = () =>
  useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });

describe('ProfileScreen', () => {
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
    useToastStore.getState().hide();
    jest.mocked(getAccountDetails).mockResolvedValue({ email: 'cook@example.com', methods: [] });
    jest.mocked(isSubscriberNow).mockReturnValue(false);
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
    useAuthGateStore.setState({ request: null });
    jest.mocked(getProfile).mockResolvedValue({
      id: 'u1',
      name: 'Ліна',
      bio: 'Печу хліб',
      avatarPath: null,
      relation: 'self',
      friendsCount: 2,
      recipesCount: 0,
    });
    jest.mocked(countUnreadNotifications).mockResolvedValue(3);
    jest.mocked(shareLink).mockResolvedValue(true);
  });

  it('I1 · a guest gets the sign-in sheet (припущення) and the settings', async () => {
    await renderScreen();

    expect(screen.queryByTestId('profile-bell')).toBeNull();
    expect(screen.getByTestId('profile-settings-cooking')).toBeTruthy();
    await fireEvent.press(screen.getByText('Увійти або створити акаунт'));

    expect(useAuthGateStore.getState().request?.action).toBe('profile');
  });

  it('I1 · shows the name and the bio; the community waits', async () => {
    signIn();
    await renderScreen();

    await waitFor(() => expect(screen.getByText('Ліна')).toBeTruthy());
    expect(screen.getByText('Печу хліб')).toBeTruthy();
    expect(screen.queryByTestId('profile-friends')).toBeNull();
    expect(screen.queryByTestId('profile-share')).toBeNull();
    expect(screen.queryByTestId('profile-bell')).toBeNull();
    expect(screen.queryByTestId('profile-recipes')).toBeNull();
    expect(countUnreadNotifications).not.toHaveBeenCalled();
  });

  it('I1 · the avatar with its «+» opens the edit screen; no separate «Редагувати»', async () => {
    signIn();
    await renderScreen();

    expect(screen.queryByText('Редагувати')).toBeNull();
    await fireEvent.press(await screen.findByRole('button', { name: 'Редагувати профіль' }));

    expect(track).toHaveBeenCalledWith('profile_edit_opened');
    expect(mockRouter.push).toHaveBeenCalledWith('/profile/edit');
  });

  it('I1 · «Акаунт» shows the email and opens the account screen', async () => {
    signIn();
    await renderScreen();

    await fireEvent.press(await screen.findByRole('button', { name: 'Акаунт, cook@example.com' }));

    expect(track).toHaveBeenCalledWith('settings_section_opened', { section: 'account' });
    expect(mockRouter.push).toHaveBeenCalledWith('/settings/account');
  });

  it('I1 · a guest opens «Акаунт» too: to sign in or delete their data', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('profile-settings-account'));

    expect(mockRouter.push).toHaveBeenCalledWith('/settings/account');
  });

  it('I1 · a guest is asked to sign in to keep their data', async () => {
    await renderScreen();

    expect(screen.getByText('Увійди, щоб зберегти свої дані')).toBeTruthy();
  });

  it('I1 · «Смаки та обладнання» opens A3 in edit mode', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('profile-settings-tastes'));

    expect(track).toHaveBeenCalledWith('settings_section_opened', { section: 'tastes' });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/tastes',
      params: { mode: 'edit' },
    });
  });

  it.each(['cooking', 'notifications', 'general'] as const)(
    'I1 · the «%s» group opens its screen of I5',
    async group => {
      await renderScreen();

      await fireEvent.press(screen.getByTestId(`profile-settings-${group}`));

      expect(track).toHaveBeenCalledWith('settings_section_opened', { section: group });
      expect(mockRouter.push).toHaveBeenCalledWith(`/settings/${group}`);
    },
  );

  it('I1 · «Одиниці та мова» shows the current values', async () => {
    await renderScreen();

    expect(
      screen.getByRole('button', { name: 'Одиниці та мова, Метричні · Українська' }),
    ).toBeTruthy();
  });

  it('I1 · «Підписка» without a subscription opens J1', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('profile-settings-subscription'));

    expect(track).toHaveBeenCalledWith('settings_section_opened', { section: 'subscription' });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'settings' },
    });
  });

  it('A3 · back from a save, I1 says «Збережено»', async () => {
    mockParams = { saved: '1' };
    await renderScreen();

    expect(useToastStore.getState().message).toBe('Збережено');
  });

  describe('with the community', () => {
    beforeEach(() => {
      community = jest.replaceProperty(FEATURES, 'community', true);
    });

    it('I1 · shows the friends count', async () => {
      signIn();
      await renderScreen();

      await waitFor(() => expect(screen.getByText('Друзі (2)')).toBeTruthy());
    });

    it('I1 · «Друзі» opens I3', async () => {
      signIn();
      await renderScreen();

      await fireEvent.press(screen.getByTestId('profile-friends'));

      expect(track).toHaveBeenCalledWith('friends_opened', { source: 'profile' });
      expect(mockRouter.push).toHaveBeenCalledWith('/friends');
    });

    it('I1 · the bell opens the notifications with the unread count', async () => {
      signIn();
      await renderScreen();
      await waitFor(() => expect(screen.getByLabelText('Сповіщення, є непрочитані')).toBeTruthy());

      await fireEvent.press(screen.getByTestId('profile-bell'));

      expect(track).toHaveBeenCalledWith('notifications_opened', {
        source: 'profile',
        unread_count: 3,
      });
      expect(mockRouter.push).toHaveBeenCalledWith('/notifications');
    });

    it('I1 · «Поділитись профілем» shares the own link', async () => {
      signIn();
      await renderScreen();

      await fireEvent.press(screen.getByTestId('profile-share'));

      expect(track).toHaveBeenCalledWith('profile_shared', { is_own: true });
      expect(shareLink).toHaveBeenCalledWith({
        message: 'Мої рецепти — тут',
        url: 'cookingapp://user/u1',
      });
    });
  });
});
