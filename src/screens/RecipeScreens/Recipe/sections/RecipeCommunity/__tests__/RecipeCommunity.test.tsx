import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { RecipeCommunity } from '~/screens/RecipeScreens/Recipe/sections/RecipeCommunity';
import { getCommentCounts, listComments, listCookedPhotos } from '~/shared/api/comments';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';

const RECIPE_ID = '5b0e4f0a-3c1d-4e2f-9a8b-7c6d5e4f3a2b';
const mockRouter = { push: jest.fn() };

jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
jest.mock('~/shared/api/comments', () => ({
  ...jest.requireActual('~/shared/api/comments'),
  listComments: jest.fn(),
  getCommentCounts: jest.fn(),
  listCookedPhotos: jest.fn(),
  mediaUrl: jest.fn(),
}));
jest.mock('~/shared/api/queries/people', () => ({ useAvatarUrl: () => ({ data: undefined }) }));
jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));

const author = { id: 'u2', name: 'Оксана', avatarPath: null };

const renderSection = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RecipeCommunity recipeId={RECIPE_ID} />
    </QueryClientProvider>,
  );

describe('RecipeCommunity', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getCommentCounts).mockResolvedValue({ comments: 2, questions: 1 });
    jest.mocked(listComments).mockResolvedValue([
      {
        id: 'c1',
        author,
        body: 'Смачно',
        photoPath: null,
        createdAt: 1,
        likesCount: 0,
        isLiked: false,
        kind: 'comment',
        repliesCount: 0,
        hasAnswer: false,
      },
    ]);
    jest.mocked(listCookedPhotos).mockResolvedValue([
      {
        id: 'p1',
        recipeId: RECIPE_ID,
        author,
        photoPath: 'u2/p1.jpg',
        caption: '',
        createdAt: 1,
        likesCount: 0,
        isLiked: false,
      },
    ]);
  });

  it('D1 · «Усі коментарі (N)» and «Запитати» open D3', async () => {
    await renderSection();

    await fireEvent.press(await screen.findByText('Усі коментарі (3)'));
    expect(track).toHaveBeenCalledWith('comments_opened', { recipe_id: RECIPE_ID, source: 'all' });

    await fireEvent.press(screen.getByTestId('community-ask'));
    expect(track).toHaveBeenCalledWith('comments_opened', { recipe_id: RECIPE_ID, source: 'ask' });
    expect(mockRouter.push).toHaveBeenLastCalledWith({
      pathname: '/recipe/[id]/comments',
      params: { id: RECIPE_ID, ask: '1' },
    });
  });

  it('D1 · a photo of the strip opens D4 on it', async () => {
    await renderSection();

    await fireEvent.press(await screen.findByTestId('community-photo-p1'));

    expect(track).toHaveBeenCalledWith('cooked_photos_opened', {
      recipe_id: RECIPE_ID,
      source: 'strip',
    });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]/photos',
      params: { id: RECIPE_ID, photoId: 'p1' },
    });
  });
});
