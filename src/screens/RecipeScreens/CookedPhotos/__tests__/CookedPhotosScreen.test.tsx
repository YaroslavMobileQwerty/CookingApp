import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { CookedPhotosScreen } from '~/screens/RecipeScreens/CookedPhotos';
import {
  type CookedPhoto,
  listCookedPhotos,
  postCookedPhoto,
  setCookedPhotoLike,
} from '~/shared/api/comments';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { pickPhoto } from '~/shared/services/photo';
import { useAuthStore } from '~/shared/store/auth';
import { useAuthGateStore } from '~/shared/store/authGate';
import { useNetworkStore } from '~/shared/store/network';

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
  listCookedPhotos: jest.fn(),
  postCookedPhoto: jest.fn(),
  setCookedPhotoLike: jest.fn(),
  deleteCookedPhoto: jest.fn(),
  mediaUrl: jest.fn(),
}));
jest.mock('~/shared/api/queries/people', () => ({
  useAvatarUrl: () => ({ data: undefined }),
}));
jest.mock('~/shared/services/photo', () => ({
  ...jest.requireActual('~/shared/services/photo'),
  pickPhoto: jest.fn(),
}));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

const photo = (id: string, caption = ''): CookedPhoto => ({
  id,
  recipeId: RECIPE_ID,
  author: { id: `author-${id}`, name: 'Марія', avatarPath: null },
  photoPath: `author-${id}/${id}.jpg`,
  caption,
  createdAt: 1,
  likesCount: 0,
  isLiked: false,
});

const NO_GC = { gcTime: Infinity };

const renderScreen = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: NO_GC, mutations: NO_GC } })}
    >
      <CookedPhotosScreen />
    </QueryClientProvider>,
  );

describe('CookedPhotosScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { id: RECIPE_ID };
    useAuthStore.setState({ status: 'ready', user: { id: 'me-1', isAnonymous: false } });
    useAuthGateStore.setState({ request: null });
    useNetworkStore.setState({ isOnline: true });
    jest.mocked(listCookedPhotos).mockResolvedValue([photo('p1', 'Вийшло!'), photo('p2')]);
    jest.mocked(setCookedPhotoLike).mockResolvedValue(1);
    jest.mocked(postCookedPhoto).mockResolvedValue('p3');
    jest.mocked(pickPhoto).mockResolvedValue({ uri: 'file:///dish.jpg' });
  });

  it('D4 · a photo of the grid opens full screen with its author and caption', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('photo-p1'));

    expect(track).toHaveBeenCalledWith('cooked_photo_viewed', { photo_id: 'p1', position: 1 });
    expect(screen.getByTestId('photos-viewer')).toBeTruthy();
    expect(screen.getByTestId('photo-caption')).toHaveTextContent('Вийшло!');
    await fireEvent.press(screen.getByTestId('photos-viewer-close'));
    expect(screen.queryByTestId('photos-viewer')).toBeNull();
  });

  it('D4 · opened on one photo from D1 or I4', async () => {
    mockParams = { id: RECIPE_ID, photoId: 'p2' };
    await renderScreen();

    expect(await screen.findByTestId('photos-viewer')).toBeTruthy();
    expect(track).toHaveBeenCalledWith('cooked_photo_viewed', { photo_id: 'p2', position: 2 });
  });

  it('D4 · the author opens I2; the heart turns at once', async () => {
    await renderScreen();
    await fireEvent.press(await screen.findByTestId('photo-p1'));

    await fireEvent.press(screen.getByTestId('photo-like'));
    expect(track).toHaveBeenCalledWith('cooked_photo_liked', { photo_id: 'p1', liked: true });
    await waitFor(() => expect(setCookedPhotoLike).toHaveBeenCalledWith('p1', true));

    await fireEvent.press(screen.getByTestId('photo-author'));
    expect(track).toHaveBeenCalledWith('profile_opened', {
      target_user_id: 'author-p1',
      source: 'photos',
    });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/user/[id]',
      params: { id: 'author-p1' },
    });
  });

  it('D4 · «Додати своє фото» → camera → caption → «Опублікувати»', async () => {
    await renderScreen();
    await screen.findByTestId('photo-p1');

    await fireEvent.press(screen.getByTestId('photos-add'));
    expect(track).toHaveBeenCalledWith('cooked_photo_add_tapped', {
      recipe_id: RECIPE_ID,
      source: 'photos',
    });
    await fireEvent.press(await screen.findByText('Камера'));
    await fireEvent.changeText(await screen.findByTestId('caption-input'), ' Мій борщ ');
    await fireEvent.press(screen.getByTestId('caption-publish'));

    await waitFor(() =>
      expect(postCookedPhoto).toHaveBeenCalledWith({
        recipeId: RECIPE_ID,
        photoUri: 'file:///dish.jpg',
        caption: 'Мій борщ',
      }),
    );
    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('cooked_photo_posted', {
        recipe_id: RECIPE_ID,
        source: 'photos',
        has_caption: true,
      }),
    );
  });

  it('D4 · a guest adding a photo gets A4', async () => {
    useAuthStore.setState({ user: { id: 'g1', isAnonymous: true } });
    await renderScreen();
    await screen.findByTestId('photo-p1');

    await fireEvent.press(screen.getByTestId('photos-add'));

    expect(useAuthGateStore.getState().request?.action).toBe('photo_post');
  });

  it('D4 · no photos yet says so', async () => {
    jest.mocked(listCookedPhotos).mockResolvedValue([]);
    await renderScreen();

    expect(await screen.findByTestId('photos-empty')).toBeTruthy();
  });
});
