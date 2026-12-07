import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { CommentsScreen } from '~/screens/RecipeScreens/Comments';
import {
  type CommentThread,
  deleteComment,
  listComments,
  listReplies,
  postComment,
  setCommentLike,
} from '~/shared/api/comments';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { useAuthGateStore } from '~/shared/store/authGate';
import { useNetworkStore } from '~/shared/store/network';
import { useReportStore } from '~/shared/store/report';

const RECIPE_ID = '5b0e4f0a-3c1d-4e2f-9a8b-7c6d5e4f3a2b';
const mockRouter = { push: jest.fn(), back: jest.fn() };
let mockParams: Record<string, string> = {};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/api/comments', () => ({
  ...jest.requireActual('~/shared/api/comments'),
  listComments: jest.fn(),
  listReplies: jest.fn(),
  postComment: jest.fn(),
  setCommentLike: jest.fn(),
  deleteComment: jest.fn(),
  markAnswer: jest.fn(),
  mediaUrl: jest.fn(),
}));
jest.mock('~/shared/api/queries/recipes', () => ({
  useRecipe: () => ({ data: undefined }),
}));
jest.mock('~/shared/api/queries/people', () => ({
  useProfile: () => ({ data: { name: 'Я', avatarPath: null } }),
  useAvatarUrl: () => ({ data: undefined }),
}));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const thread = (overrides: Partial<CommentThread>): CommentThread => ({
  id: 'c1',
  author: { id: 'u2', name: 'Оксана', avatarPath: null },
  body: 'Дуже смачно',
  photoPath: null,
  createdAt: 1,
  likesCount: 0,
  isLiked: false,
  kind: 'comment',
  repliesCount: 0,
  hasAnswer: false,
  ...overrides,
});

const NO_GC = { gcTime: Infinity };

const renderScreen = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: NO_GC, mutations: NO_GC } })}
    >
      <CommentsScreen />
    </QueryClientProvider>,
  );

describe('CommentsScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { id: RECIPE_ID };
    useAuthStore.setState({ status: 'ready', user: { id: 'me-1', isAnonymous: false } });
    useAuthGateStore.setState({ request: null });
    useNetworkStore.setState({ isOnline: true });
    useReportStore.setState({ target: null, onBlocked: null });
    jest
      .mocked(listComments)
      .mockImplementation(async (_recipe, kind) =>
        kind === 'comment'
          ? [thread({ id: 'c1', repliesCount: 1 })]
          : [thread({ id: 'q1', kind: 'question', body: 'Можна без цукру?' })],
      );
    jest
      .mocked(listReplies)
      .mockResolvedValue([{ ...thread({ id: 'r1', body: 'Дякую!' }), isAnswer: false }]);
    jest.mocked(postComment).mockResolvedValue('new-1');
    jest.mocked(setCommentLike).mockResolvedValue(1);
    jest.mocked(deleteComment).mockResolvedValue();
  });

  it('D3 · lists comments; the «Питання» tab switches the list', async () => {
    await renderScreen();

    expect(await screen.findByText('Дуже смачно')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('comments-tabs-question'));

    expect(track).toHaveBeenCalledWith('comments_tab_changed', { tab: 'question' });
    expect(await screen.findByText('Можна без цукру?')).toBeTruthy();
  });

  it('D3 · «Надіслати» is off until there is text, then posts and reports it', async () => {
    await renderScreen();
    await screen.findByText('Дуже смачно');

    expect(screen.getByTestId('comments-send')).toBeDisabled();
    await fireEvent.changeText(screen.getByTestId('comments-input'), '  Супер  ');
    await fireEvent.press(screen.getByTestId('comments-send'));

    await waitFor(() =>
      expect(postComment).toHaveBeenCalledWith({
        recipeId: RECIPE_ID,
        kind: 'comment',
        body: 'Супер',
        photoUri: null,
        replyTo: null,
      }),
    );
    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('comment_posted', {
        recipe_id: RECIPE_ID,
        kind: 'comment',
        has_photo: false,
        length: 5,
        is_reply: false,
      }),
    );
  });

  it('D3 · a failed send stays as «Не надіслано» with «Повторити»', async () => {
    jest.mocked(postComment).mockRejectedValueOnce(new Error('boom'));
    await renderScreen();
    await screen.findByText('Дуже смачно');

    await fireEvent.changeText(screen.getByTestId('comments-input'), 'Ще раз');
    await fireEvent.press(screen.getByTestId('comments-send'));

    expect(await screen.findByText('Не надіслано')).toBeTruthy();
    await fireEvent.press(screen.getByText('Повторити'));
    await waitFor(() => expect(postComment).toHaveBeenCalledTimes(2));
  });

  it('D3 · «Відповісти» answers the thread; replies open with «Показати відповіді»', async () => {
    await renderScreen();
    await screen.findByText('Дуже смачно');

    await fireEvent.press(screen.getByTestId('thread-c1-expand'));
    expect(track).toHaveBeenCalledWith('comment_replies_expanded', { comment_id: 'c1' });
    expect(await screen.findByText('Дякую!')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('comment-c1-reply'));
    expect(track).toHaveBeenCalledWith('comment_reply_started', { comment_id: 'c1' });
    expect(screen.getByText('Відповідь для Оксана')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('comments-input'), 'Згодна');
    await fireEvent.press(screen.getByTestId('comments-send'));

    await waitFor(() =>
      expect(postComment).toHaveBeenCalledWith(expect.objectContaining({ replyTo: 'c1' })),
    );
  });

  it('D3 · the heart turns at once; a guest is asked to sign in', async () => {
    await renderScreen();
    await screen.findByText('Дуже смачно');

    await fireEvent.press(screen.getByTestId('comment-c1-like'));
    expect(track).toHaveBeenCalledWith('comment_liked', { comment_id: 'c1', liked: true });
    expect(screen.getByTestId('comment-c1-likes')).toHaveTextContent('1');
    await waitFor(() => expect(setCommentLike).toHaveBeenCalledWith('c1', true));
    await act(async () => {});

    useAuthStore.setState({ user: { id: 'g1', isAnonymous: true } });
    await fireEvent.press(screen.getByTestId('comment-c1-like'));
    expect(useAuthGateStore.getState().request?.action).toBe('like');
  });

  it("D3 · «⋯» on someone else's record opens the report sheet", async () => {
    await renderScreen();
    await screen.findByText('Дуже смачно');

    await fireEvent.press(screen.getByTestId('comment-c1-more'));
    await fireEvent.press(await screen.findByText('Поскаржитись'));

    expect(track).toHaveBeenCalledWith('report_opened', {
      target_kind: 'comment',
      target_id: 'c1',
    });
    expect(useReportStore.getState().target).toEqual({ kind: 'comment', id: 'c1', userId: 'u2' });
  });

  it('D3 · «⋯» → «Видалити» on my own record asks first, then deletes it', async () => {
    jest
      .mocked(listComments)
      .mockResolvedValue([
        thread({ id: 'mine', author: { id: 'me-1', name: 'Я', avatarPath: null } }),
      ]);
    await renderScreen();
    await screen.findByText('Дуже смачно');

    await fireEvent.press(screen.getByTestId('comment-mine-more'));
    await fireEvent.press(await screen.findByTestId('comments-menu-delete'));
    await fireEvent.press(await screen.findByTestId('comments-delete-confirm'));

    await waitFor(() => expect(deleteComment).toHaveBeenCalledWith('mine', null));
    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('comment_deleted', {
        comment_id: 'mine',
        kind: 'comment',
      }),
    );
  });

  it('D3 · a guest focusing the field gets A4', async () => {
    useAuthStore.setState({ user: { id: 'g1', isAnonymous: true } });
    await renderScreen();
    await screen.findByText('Дуже смачно');

    await fireEvent(screen.getByTestId('comments-input'), 'focus');

    expect(track).toHaveBeenCalledWith('comment_composer_focused', { kind: 'comment' });
    expect(useAuthGateStore.getState().request?.action).toBe('comment_post');
  });

  it('D3 · «Запитати» from D1 opens on the questions', async () => {
    mockParams = { id: RECIPE_ID, ask: '1' };
    await renderScreen();

    expect(await screen.findByText('Можна без цукру?')).toBeTruthy();
  });
});
