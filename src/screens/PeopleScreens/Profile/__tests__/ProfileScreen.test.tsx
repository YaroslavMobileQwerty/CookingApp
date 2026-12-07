import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { ProfileScreen } from '~/screens/PeopleScreens/Profile';
import { countUnreadNotifications, getProfile } from '~/shared/api/people';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { shareLink } from '~/shared/services/share';
import { useAuthStore } from '~/shared/store/auth';
import { useAuthGateStore } from '~/shared/store/authGate';

const mockRouter = { push: jest.fn(), back: jest.fn() };

jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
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
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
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

  it('I1 · a guest gets the sign-in sheet (припущення)', async () => {
    await renderScreen();

    expect(screen.queryByTestId('profile-bell')).toBeNull();
    await fireEvent.press(screen.getByText('Увійти або створити акаунт'));

    expect(useAuthGateStore.getState().request?.action).toBe('profile');
  });

  it('I1 · shows the name, bio and the friends count', async () => {
    signIn();
    await renderScreen();

    await waitFor(() => expect(screen.getByText('Ліна')).toBeTruthy());
    expect(screen.getByText('Печу хліб')).toBeTruthy();
    expect(screen.getByText('Друзі (2)')).toBeTruthy();
  });

  it('I1 · «Редагувати» and «Друзі» open their screens', async () => {
    signIn();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('profile-edit'));
    expect(track).toHaveBeenCalledWith('profile_edit_opened');
    expect(mockRouter.push).toHaveBeenCalledWith('/profile/edit');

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

  it('I1 · the gear opens the settings', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('profile-settings'));

    expect(track).toHaveBeenCalledWith('settings_opened');
    expect(mockRouter.push).toHaveBeenCalledWith('/settings');
  });
});
