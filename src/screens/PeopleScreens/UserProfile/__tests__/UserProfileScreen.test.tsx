import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { UserProfileScreen } from '~/screens/PeopleScreens/UserProfile';
import { blockUser } from '~/shared/api/moderation';
import {
  acceptFriendInvite,
  answerFriendRequest,
  cancelFriendRequest,
  getProfile,
  listAuthorRecipes,
  type Profile,
  sendFriendRequest,
} from '~/shared/api/people';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { useAuthGateStore } from '~/shared/store/authGate';
import { useNetworkStore } from '~/shared/store/network';
import { useReportStore } from '~/shared/store/report';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  navigate: jest.fn(),
  canGoBack: () => true,
};
let mockParams: { id: string; invite?: string } = { id: 'p1' };

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/api/people', () => ({
  ...jest.requireActual('~/shared/api/people'),
  getProfile: jest.fn(),
  listAuthorRecipes: jest.fn(),
  sendFriendRequest: jest.fn(),
  cancelFriendRequest: jest.fn(),
  answerFriendRequest: jest.fn(),
  removeFriend: jest.fn(),
  acceptFriendInvite: jest.fn(),
  avatarUrl: jest.fn(),
}));
jest.mock('~/shared/api/moderation', () => ({
  ...jest.requireActual('~/shared/api/moderation'),
  blockUser: jest.fn(),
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
      <UserProfileScreen />
    </QueryClientProvider>,
  );

const person = (patch: Partial<Profile> = {}): Profile => ({
  id: 'p1',
  name: 'Оксана',
  bio: 'Печу щонеділі',
  avatarPath: null,
  relation: 'none',
  friendsCount: 0,
  recipesCount: 0,
  ...patch,
});

const signIn = () =>
  useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });

describe('UserProfileScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { id: 'p1' };
    signIn();
    useNetworkStore.setState({ isOnline: true });
    useAuthGateStore.setState({ request: null });
    useReportStore.setState({ target: null, onBlocked: null });
    jest.mocked(getProfile).mockResolvedValue(person());
    jest.mocked(listAuthorRecipes).mockResolvedValue([]);
    jest.mocked(sendFriendRequest).mockResolvedValue('sent');
    jest.mocked(cancelFriendRequest).mockResolvedValue();
    jest.mocked(answerFriendRequest).mockResolvedValue('friends');
    jest.mocked(blockUser).mockResolvedValue();
  });

  it('I2 · «Додати в друзі» sends the request', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('user-profile-add'));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('friend_request_sent', {
        target_user_id: 'p1',
        source: 'profile',
      }),
    );
    expect(sendFriendRequest).toHaveBeenCalledWith('p1');
  });

  it('I2 · a guest gets A4 before the request', async () => {
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: true } });
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('user-profile-add'));

    expect(useAuthGateStore.getState().request?.action).toBe('friend_request');
    expect(sendFriendRequest).not.toHaveBeenCalled();
  });

  it('I2 · «Запит надіслано» asks before cancelling', async () => {
    jest.mocked(getProfile).mockResolvedValue(person({ relation: 'sent' }));
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('user-profile-sent'));
    await fireEvent.press(screen.getByText('Скасувати запит'));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('friend_request_cancelled', { target_user_id: 'p1' }),
    );
    expect(cancelFriendRequest).toHaveBeenCalledWith('p1');
  });

  it('I2 · «Прийняти» answers the request', async () => {
    jest.mocked(getProfile).mockResolvedValue(person({ relation: 'received' }));
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('user-profile-accept'));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('friend_request_answered', {
        target_user_id: 'p1',
        accepted: true,
        source: 'profile',
      }),
    );
    expect(answerFriendRequest).toHaveBeenCalledWith('p1', true);
  });

  it('I2 · «⋯» → «Поскаржитись» opens I6 for the person', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('user-profile-more'));
    await fireEvent.press(screen.getByTestId('user-profile-menu-report'));

    expect(track).toHaveBeenCalledWith('report_opened', { target_kind: 'user', target_id: 'p1' });
    expect(useReportStore.getState().target).toEqual({ kind: 'user', id: 'p1', userId: 'p1' });
  });

  it('I2 · «⋯» → «Заблокувати» confirms, blocks and goes back', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('user-profile-more'));
    await fireEvent.press(screen.getByTestId('user-profile-menu-block'));
    await fireEvent.press(screen.getByTestId('user-profile-block-confirm-confirm'));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('user_blocked', {
        target_user_id: 'p1',
        source: 'profile',
      }),
    );
    expect(blockUser).toHaveBeenCalledWith('u1', 'p1');
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('J2 · offline, the request does not go and «Потрібна мережа» shows', async () => {
    await renderScreen();
    await screen.findByTestId('user-profile-add');
    useNetworkStore.setState({ isOnline: false });

    await fireEvent.press(screen.getByTestId('user-profile-add'));

    expect(sendFriendRequest).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith('offline_action_blocked', { action: 'friends' });
  });

  it('J · an invite link puts the request in front of me', async () => {
    mockParams = { id: 'p1', invite: 'tok' };
    jest.mocked(acceptFriendInvite).mockResolvedValue({ inviterId: 'p1', relation: 'received' });
    await renderScreen();

    await waitFor(() => expect(acceptFriendInvite).toHaveBeenCalledWith('tok'));
  });

  it('my own id goes to I1', async () => {
    mockParams = { id: 'u1' };
    await renderScreen();

    expect(mockRouter.replace).toHaveBeenCalledWith('/profile');
  });
});
