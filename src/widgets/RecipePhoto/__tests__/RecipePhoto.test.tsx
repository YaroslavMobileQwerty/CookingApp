import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { cacheRecipeMedia } from '~/shared/services/recipeMedia';
import { useRecipeMediaStore } from '~/shared/store/recipeMedia';
import { RecipePhoto } from '~/widgets/RecipePhoto';

jest.mock('~/shared/services/recipeMedia', () => ({
  ...jest.requireActual('~/shared/services/recipeMedia'),
  cacheRecipeMedia: jest.fn(() => Promise.resolve()),
}));

const fallback = <Text testID="fallback">icon</Text>;

beforeEach(() => {
  jest.clearAllMocks();
  useRecipeMediaStore.setState({ byPath: {} });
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

    expect(screen.getByTestId('cover').props.source).toEqual({
      uri: 'https://signed/cover',
      cache: 'force-cache',
    });
    expect(screen.getByLabelText('Омлет')).toBeTruthy();
    expect(screen.queryByTestId('fallback')).toBeNull();
  });

  it('a photo picked on the device shows as it is', async () => {
    await render(
      <RecipePhoto path="file:///cover.jpg" accessibilityLabel="Омлет" testID="cover" />,
    );

    expect(screen.getByTestId('cover').props.source).toEqual({ uri: 'file:///cover.jpg' });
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

    await fireEvent(screen.getByTestId('cover'), 'error');

    expect(screen.getByTestId('fallback')).toBeTruthy();
  });
});
