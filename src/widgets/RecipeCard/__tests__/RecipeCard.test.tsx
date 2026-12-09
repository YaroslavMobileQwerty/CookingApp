import { fireEvent, render, screen } from '@testing-library/react-native';

import { useRecipeMediaStore } from '~/shared/store/recipeMedia';
import { RecipeCard } from '~/widgets/RecipeCard';

jest.mock('~/shared/services/recipeMedia', () => ({
  ...jest.requireActual('~/shared/services/recipeMedia'),
  cacheRecipeMedia: jest.fn(() => Promise.resolve()),
}));

const onPress = jest.fn();

const renderCard = (coverPhoto?: string) =>
  render(
    <RecipeCard
      title="Омлет"
      meta="15 хв"
      process="pan"
      coverPhoto={coverPhoto}
      hasDivider={false}
      onPress={onPress}
      testID="card"
    />,
  );

beforeEach(() => {
  jest.clearAllMocks();
  useRecipeMediaStore.setState({ byPath: {} });
});

describe('RecipeCard', () => {
  it('README «Картка рецепта» · shows the cover on the thumbnail', async () => {
    useRecipeMediaStore.setState({ byPath: { 'base/r/cover.jpg': 'https://signed/cover' } });
    await renderCard('base/r/cover.jpg');

    expect(screen.getByTestId('card-cover')).toBeTruthy();
  });

  it('draws the main process without a cover', async () => {
    await renderCard();

    expect(screen.queryByTestId('card-cover')).toBeNull();
  });

  it('H1 «Усі» · writes where the recipe came from, and says it', async () => {
    await render(
      <RecipeCard
        title="Омлет"
        meta="15 хв"
        process="pan"
        hasDivider={false}
        onPress={onPress}
        mark={{ label: 'переписано', isAccent: true }}
        testID="card"
      />,
    );

    expect(screen.getByTestId('card-mark')).toHaveTextContent('переписано');
    expect(screen.getByLabelText('Омлет, 15 хв, переписано')).toBeTruthy();
  });

  it('opens the recipe on tap', async () => {
    await renderCard();

    await fireEvent.press(screen.getByTestId('card'));

    expect(onPress).toHaveBeenCalled();
  });
});
