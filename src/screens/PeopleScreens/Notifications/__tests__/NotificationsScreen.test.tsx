import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { NotificationsScreen } from '~/screens/PeopleScreens/Notifications';
import { answerFriendRequest, listNotifications, markNotificationsRead } from '~/shared/api/people';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import {
  getNotificationsPermission,
  openAppSettings,
  requestNotificationsPermission,
} from '~/shared/services/notifications';
import { useAuthStore } from '~/shared/store/auth';
import { useNetworkStore } from '~/shared/store/network';

const mockRouter = { push: jest.fn(), back: jest.fn() };

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (effect: () => void) => {
    const { useEffect } = jest.requireActual('react');
    useEffect(effect, [effect]);
  },
}));
jest.mock('~/shared/api/people', () => ({
  ...jest.requireActual('~/shared/api/people'),
  listNotifications: jest.fn(),
  markNotificationsRead: jest.fn(),
  answerFriendRequest: jest.fn(),
  avatarUrl: jest.fn(),
}));
jest.mock('~/shared/services/notifications', () => ({
  getNotificationsPermission: jest.fn(),
  requestNotificationsPermission: jest.fn(),
  openAppSettings: jest.fn(),
}));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

const NO_GC = { gcTime: Infinity };

const renderScreen = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: NO_GC, mutations: NO_GC } })}
    >
      <NotificationsScreen />
    </QueryClientProvider>,
  );

const actor = (id: string, name: string) => ({ id, name, avatarPath: null });

describe('NotificationsScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });
    useNetworkStore.setState({ isOnline: true });
    jest.mocked(listNotifications).mockResolvedValue([
      {
        id: 'n1',
        kind: 'friend_request',
        actor: actor('t1', 'Тарас'),
        recipeId: null,
        recipeTitle: null,
        targetId: null,
        createdAt: 3,
        isRead: false,
      },
      {
        id: 'n2',
        kind: 'answer',
        actor: actor('o1', 'Оксана'),
        recipeId: 'r1',
        recipeTitle: 'Борщ',
        targetId: 'c1',
        createdAt: 2,
        isRead: false,
      },
      {
        id: 'n3',
        kind: 'friend_cooked',
        actor: actor('o1', 'Оксана'),
        recipeId: 'r1',
        recipeTitle: 'Борщ',
        targetId: null,
        createdAt: 1,
        isRead: true,
      },
    ]);
    jest.mocked(markNotificationsRead).mockResolvedValue(1);
    jest.mocked(answerFriendRequest).mockResolvedValue('friends');
    jest.mocked(getNotificationsPermission).mockResolvedValue({
      status: 'granted',
      canAskAgain: true,
    });
  });

  it('I4 · an answer opens D3 on the record and becomes read', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('notification-n2-open'));

    expect(track).toHaveBeenCalledWith('notification_item_tapped', { type: 'reply' });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]/comments',
      params: { id: 'r1', commentId: 'c1' },
    });
    await waitFor(() => expect(markNotificationsRead).toHaveBeenCalledWith(['n2']));
  });

  it('I4 · a friend request opens I2', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('notification-n1-open'));

    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/user/[id]', params: { id: 't1' } });
  });

  it('I4 · «друг приготував» without a photo opens D1', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('notification-n3-open'));

    expect(track).toHaveBeenCalledWith('notification_item_tapped', { type: 'friend_cooked' });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: 'r1' },
    });
    expect(markNotificationsRead).not.toHaveBeenCalled();
  });

  it('I4 · «Прийняти» in the record answers without leaving', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('notification-n1-accept'));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('friend_request_answered', {
        target_user_id: 't1',
        accepted: true,
        source: 'notifications',
      }),
    );
    expect(answerFriendRequest).toHaveBeenCalledWith('t1', true);
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('I4 · «Позначити все прочитаним» reads everything', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('notifications-mark-all'));

    await waitFor(() => expect(track).toHaveBeenCalledWith('notifications_all_read', { count: 2 }));
    expect(markNotificationsRead).toHaveBeenCalledWith(undefined);
  });

  it('I4 · without permission the banner asks the system', async () => {
    jest
      .mocked(getNotificationsPermission)
      .mockResolvedValue({ status: 'undetermined', canAskAgain: true });
    jest.mocked(requestNotificationsPermission).mockResolvedValue('granted');
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('notifications-enable'));

    expect(track).toHaveBeenCalledWith('notifications_settings_opened', {
      source: 'notifications',
    });
    await waitFor(() => expect(requestNotificationsPermission).toHaveBeenCalled());
    expect(openAppSettings).not.toHaveBeenCalled();
  });

  it('I4 · once refused, the banner opens the system settings', async () => {
    jest
      .mocked(getNotificationsPermission)
      .mockResolvedValue({ status: 'denied', canAskAgain: false });
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('notifications-enable'));

    await waitFor(() => expect(openAppSettings).toHaveBeenCalled());
  });

  it('I4 · an empty feed says what will appear', async () => {
    jest.mocked(listNotifications).mockResolvedValue([]);
    await renderScreen();

    expect(await screen.findByTestId('notifications-empty')).toBeTruthy();
    expect(screen.queryByTestId('notifications-mark-all')).toBeNull();
  });
});
