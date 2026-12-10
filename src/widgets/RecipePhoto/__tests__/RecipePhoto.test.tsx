import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { cacheRecipeMedia, cacheRecipeThumb } from '~/shared/services/recipeMedia';
import { useNetworkStore } from '~/shared/store/network';
import { useRecipeMediaStore } from '~/shared/store/recipeMedia';
import { RecipePhoto } from '~/widgets/RecipePhoto';

jest.mock('~/shared/services/recipeMedia', () => ({
  ...jest.requireActual('~/shared/services/recipeMedia'),
  cacheRecipeMedia: jest.fn(() => Promise.resolve()),
  cacheRecipeThumb: jest.fn(() => Promise.resolve()),
}));

const fallback = <Text testID="fallback">icon</Text>;

// How the image hands a blurhash to the native view.
const BLUR = expect.objectContaining({ uri: expect.stringMatching(/^blurhash:/) });

beforeEach(() => {
  jest.clearAllMocks();
  useRecipeMediaStore.setState({ byPath: {} });
  useNetworkStore.setState({ isOnline: true });
});

describe('RecipePhoto', () => {
  it('shows the fallback when the recipe has no cover', async () => {
    await render(<RecipePhoto accessibilityLabel="Омлет" fallback={fallback} testID="cover" />);

    expect(screen.getByTestId('fallback')).toBeTruthy();
    expect(screen.queryByTestId('cover')).toBeNull();
    expect(cacheRecipeMedia).not.toHaveBeenCalled();
  });

  it('loads a cover not seen yet and shows the fallback until it is there', async () => {
    await render(
      <RecipePhoto path="base/r/cover.jpg" accessibilityLabel="Омлет" fallback={fallback} />,
    );

    expect(screen.getByTestId('fallback')).toBeTruthy();
    expect(cacheRecipeMedia).toHaveBeenCalledWith(['base/r/cover.jpg']);
  });

  it('shows a cover already in the image cache, offline too', async () => {
    useRecipeMediaStore.setState({ byPath: { 'base/r/cover.jpg': 'https://signed/cover' } });

    await render(
      <RecipePhoto
        path="base/r/cover.jpg"
        accessibilityLabel="Омлет"
        fallback={fallback}
        testID="cover"
      />,
    );

    expect(screen.getByTestId('cover').props.source).toEqual([{ uri: 'https://signed/cover' }]);
    expect(screen.getByLabelText('Омлет')).toBeTruthy();
    expect(screen.queryByTestId('fallback')).toBeNull();
  });

  it('a photo picked on the device shows as it is', async () => {
    await render(
      <RecipePhoto path="file:///cover.jpg" accessibilityLabel="Омлет" testID="cover" />,
    );

    expect(screen.getByTestId('cover').props.source).toEqual([{ uri: 'file:///cover.jpg' }]);
    expect(cacheRecipeMedia).not.toHaveBeenCalled();
  });

  it('falls back when the photo cannot be shown', async () => {
    useRecipeMediaStore.setState({ byPath: { 'base/r/cover.jpg': 'https://signed/cover' } });
    await render(
      <RecipePhoto
        path="base/r/cover.jpg"
        accessibilityLabel="Омлет"
        fallback={fallback}
        testID="cover"
      />,
    );

    await fireEvent(screen.getByTestId('cover'), 'error', { nativeEvent: { error: 'gone' } });

    expect(screen.getByTestId('fallback')).toBeTruthy();
  });

  it('a card shows the small copy and paints the blurhash while it is signed', async () => {
    await render(
      <RecipePhoto
        path="base/r/cover.jpg"
        isThumb
        blurhash="LKO2?U%2Tw=w"
        accessibilityLabel="Омлет"
        fallback={fallback}
        testID="cover"
      />,
    );

    expect(cacheRecipeThumb).toHaveBeenCalledWith('base/r/cover.jpg');
    expect(screen.getByTestId('cover').props.source).toEqual([BLUR]);

    useRecipeMediaStore.setState({
      byPath: { 'base/r/thumb/cover.jpg': 'https://signed/thumb' },
    });

    await waitFor(() =>
      expect(screen.getByTestId('cover').props.source).toEqual([{ uri: 'https://signed/thumb' }]),
    );
    expect(screen.getByTestId('cover').props.placeholder).toEqual([BLUR]);
  });

  it('offline a photo not on the device shows the fallback, not a blur', async () => {
    useNetworkStore.setState({ isOnline: false });

    await render(
      <RecipePhoto
        path="base/r/cover.jpg"
        isThumb
        blurhash="LKO2?U%2Tw=w"
        accessibilityLabel="Омлет"
        fallback={fallback}
      />,
    );

    expect(screen.getByTestId('fallback')).toBeTruthy();
  });
});
