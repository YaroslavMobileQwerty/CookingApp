import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { FriendsScreen } from '~/screens/PeopleScreens/Friends';
import {
  answerFriendRequest,
  createFriendInvite,
  listFriends,
  searchPeople,
  sendFriendRequest,
} from '~/shared/api/people';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { shareLink } from '~/shared/services/share';
import { useAuthStore } from '~/shared/store/auth';
import { useAuthGateStore } from '~/shared/store/authGate';
import { useNetworkStore } from '~/shared/store/network';

const mockRouter = { push: jest.fn(), back: jest.fn() };

jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => ({}) }));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/api/people', () => ({
  ...jest.requireActual('~/shared/api/people'),
  listFriends: jest.fn(),
  searchPeople: jest.fn(),
  sendFriendRequest: jest.fn(),
  answerFriendRequest: jest.fn(),
  removeFriend: jest.fn(),
  createFriendInvite: jest.fn(),
  avatarUrl: jest.fn(),
}));
jest.mock('~/shared/services/share', () => ({
  profileLink: (id: string, token?: string) => `cookingapp://user/${id}?invite=${token}`,
  shareLink: jest.fn(),
}));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const NO_GC = { gcTime: Infinity };

const renderScreen = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: NO_GC, mutations: NO_GC } })}
    >
      <FriendsScreen />
    </QueryClientProvider>,
  );

describe('FriendsScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });
    useNetworkStore.setState({ isOnline: true });
    jest.mocked(listFriends).mockResolvedValue([
      { id: 'f1', name: 'Оксана', avatarPath: null, relation: 'friends', since: 3 },
      { id: 'r1', name: 'Тарас', avatarPath: null, relation: 'received', since: 2 },
      { id: 's1', name: 'Андрій', avatarPath: null, relation: 'sent', since: 1 },
    ]);
    jest
      .mocked(searchPeople)
      .mockResolvedValue([{ id: 'm1', name: 'Марія', avatarPath: null, relation: 'none' }]);
    jest.mocked(sendFriendRequest).mockResolvedValue('sent');
    jest.mocked(answerFriendRequest).mockResolvedValue('friends');
    jest.mocked(createFriendInvite).mockResolvedValue('tok');
    jest.mocked(shareLink).mockResolvedValue(true);
  });

  it('I3 · lists friends; «Запити» carries the count', async () => {
    await renderScreen();

    expect(await screen.findByText('Оксана')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Запити, 1' })).toBeTruthy();
  });

  it('I3 · «Запити» shows the request; «Прийняти» answers it', async () => {
    await renderScreen();
    await screen.findByText('Оксана');

    await fireEvent.press(screen.getByTestId('friends-tabs-requests'));
    expect(track).toHaveBeenCalledWith('friends_tab_changed', { tab: 'requests' });

    await fireEvent.press(screen.getByTestId('friends-accept-r1'));
    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('friend_request_answered', {
        target_user_id: 'r1',
        accepted: true,
        source: 'friends',
      }),
    );
    expect(answerFriendRequest).toHaveBeenCalledWith('r1', true);
  });

  it('I3 · search finds people from two characters; «Додати» sends the request', async () => {
    await renderScreen();
    await screen.findByText('Оксана');

    await fireEvent.changeText(screen.getByTestId('friends-search'), 'М');
    await fireEvent(screen.getByTestId('friends-search'), 'submitEditing');
    expect(searchPeople).not.toHaveBeenCalled();
    expect(screen.getByText('Введи щонайменше два символи')).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('friends-search'), 'Ма');
    await fireEvent(screen.getByTestId('friends-search'), 'submitEditing');
    await screen.findByText('Марія');
    expect(track).toHaveBeenCalledWith('people_searched', { query_length: 2, results_count: 1 });

    await fireEvent.press(screen.getByTestId('friends-add-m1'));
    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('friend_request_sent', {
        target_user_id: 'm1',
        source: 'friends_search',
      }),
    );
  });

  it('I3 · a row opens the profile', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('friends-row-f1-open'));

    expect(track).toHaveBeenCalledWith('profile_opened', {
      target_user_id: 'f1',
      source: 'friends',
    });
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: '/user/[id]', params: { id: 'f1' } });
  });

  it('I3 · «Запросити посиланням» shares the personal link', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('friends-invite'));

    await waitFor(() => expect(track).toHaveBeenCalledWith('friend_invite_shared'));
    expect(shareLink).toHaveBeenCalledWith({
      message: 'Готуймо разом — додай мене в друзі',
      url: 'cookingapp://user/u1?invite=tok',
    });
  });

  it('J2 · offline, the invite does not go and «Потрібна мережа» shows', async () => {
    useNetworkStore.setState({ isOnline: false });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('friends-invite'));

    expect(createFriendInvite).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith('offline_action_blocked', { action: 'friends' });
  });

  it('I3 · a guest sees an empty list, and inviting asks to sign in first', async () => {
    useAuthStore.setState({ status: 'ready', user: { id: 'g1', isAnonymous: true } });
    useAuthGateStore.setState({ request: null });
    await renderScreen();

    expect(screen.getByTestId('friends-empty')).toBeTruthy();
    expect(listFriends).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('friends-invite'));

    expect(useAuthGateStore.getState().request?.action).toBe('friend_request');
    expect(createFriendInvite).not.toHaveBeenCalled();
  });
});
