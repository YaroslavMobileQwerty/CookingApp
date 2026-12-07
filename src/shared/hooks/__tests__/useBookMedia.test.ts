import { act, renderHook } from '@testing-library/react-native';

import { recipe, step } from '~/domain/recipe/__tests__/fixtures';
import { useBookMedia } from '~/shared/hooks/useBookMedia';
import { cacheRecipePhotos } from '~/shared/services/recipeMedia';
import { useNetworkStore } from '~/shared/store/network';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useServerRecipesStore } from '~/shared/store/serverRecipes';

jest.mock('~/shared/services/recipeMedia', () => ({
  cacheRecipePhotos: jest.fn(() => Promise.resolve()),
}));

const withPhoto = recipe('srv-1', [step('s1', { photo: { file: 'base/srv-1/s1.jpg' } })]);
const withoutPhoto = recipe('srv-2', [step('s1')]);

beforeEach(() => {
  jest.clearAllMocks();
  useOwnRecipesStore.setState({ byId: {}, addedAt: {} });
  useSavedRecipesStore.setState({ byId: {} });
  useServerRecipesStore.setState({
    byId: { [withPhoto.id]: withPhoto, [withoutPhoto.id]: withoutPhoto },
    order: [withPhoto.id, withoutPhoto.id],
  });
  useNetworkStore.setState({ isOnline: true, offlineSince: null });
});

describe('useBookMedia', () => {
  it('loads the step photos of a recipe once it is saved', async () => {
    await renderHook(() => useBookMedia());
    expect(cacheRecipePhotos).not.toHaveBeenCalled();

    await act(() => useSavedRecipesStore.getState().save(withPhoto.id, 1));

    expect(cacheRecipePhotos).toHaveBeenCalledWith([withPhoto]);
  });

  it('leaves a recipe without photos and does not load a recipe twice in a launch', async () => {
    useSavedRecipesStore.setState({ byId: { [withPhoto.id]: 1, [withoutPhoto.id]: 2 } });
    await renderHook(() => useBookMedia());

    await act(() => useSavedRecipesStore.getState().save('other', 3));

    expect(cacheRecipePhotos).toHaveBeenCalledTimes(1);
    expect(cacheRecipePhotos).toHaveBeenCalledWith([withPhoto]);
  });

  it('waits for the network', async () => {
    useNetworkStore.setState({ isOnline: false });
    useSavedRecipesStore.setState({ byId: { [withPhoto.id]: 1 } });
    await renderHook(() => useBookMedia());
    expect(cacheRecipePhotos).not.toHaveBeenCalled();

    await act(() => useNetworkStore.setState({ isOnline: true }));

    expect(cacheRecipePhotos).toHaveBeenCalledWith([withPhoto]);
  });
});
