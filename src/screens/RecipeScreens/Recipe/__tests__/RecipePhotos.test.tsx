import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import { applyEdits } from '~/domain/notebook/applyEdits';
import type { Recipe } from '~/domain/recipe/types';
import { RecipeScreen } from '~/screens/RecipeScreens/Recipe';
import { getRecipe } from '~/shared/api/recipes';
import i18n from '~/shared/i18n';
import { cacheRecipeMedia } from '~/shared/services/recipeMedia';
import { useNotebookStore } from '~/shared/store/notebook';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useRecipeMediaStore } from '~/shared/store/recipeMedia';

const OMELETTE = 'ref-spinach-omelette';
const MINE = 'own-photo-omelette';
const COVER = 'base/ref-spinach-omelette/cover.jpg';
const CC = 'CC BY-SA 4.0';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => ({ id: 'own-photo-omelette' }),
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));
jest.mock('~/shared/services/recipeMedia', () => ({
  ...jest.requireActual('~/shared/services/recipeMedia'),
  cacheRecipeMedia: jest.fn(() => Promise.resolve()),
}));

let omelette: Recipe;

const renderScreen = async () => {
  await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } })}
    >
      <RecipeScreen />
    </QueryClientProvider>,
  );
  await screen.findByTestId('recipe-title');
};

const mine = (overrides: Partial<Recipe>) =>
  useOwnRecipesStore.setState({
    byId: { [MINE]: { ...omelette, id: MINE, authorId: 'local', ...overrides } },
    addedAt: { [MINE]: 1 },
  });

describe('RecipeScreen · photos', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
    const recipe = await getRecipe(OMELETTE, 'uk');
    if (!recipe) throw new Error('No reference omelette');
    omelette = recipe;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useRecipeMediaStore.setState({ byPath: {} });
    useNotebookStore.setState({ byRecipe: {} });
  });

  it('D1 · «Шапка» shows the cover from the image cache', async () => {
    useRecipeMediaStore.setState({ byPath: { [COVER]: 'https://signed/cover' } });
    mine({ coverPhoto: COVER });

    await renderScreen();

    expect(screen.getByTestId('recipe-cover').props.source).toEqual({
      uri: 'https://signed/cover',
      cache: 'force-cache',
    });
  });

  it('D1 · a cover not on the device yet is loaded; the page does not wait for it', async () => {
    mine({ coverPhoto: COVER });

    await renderScreen();

    expect(cacheRecipeMedia).toHaveBeenCalledWith([COVER]);
    expect(screen.queryByTestId('recipe-cover')).toBeNull();
    // My own recipe draws no stand-in in an empty frame.
    expect(screen.queryByTestId('recipe-cover-placeholder')).toBeNull();
  });

  it('D1 · without a cover the page has no photo', async () => {
    mine({});

    await renderScreen();

    expect(screen.queryByTestId('recipe-cover')).toBeNull();
  });

  it('D1 · «Джерело» credits the photos apart from the text', async () => {
    mine({
      coverPhoto: COVER,
      coverCredit: { author: 'Ann', license: CC },
      source: { type: 'api', provider: 'Wikibooks', license: CC },
    });

    await renderScreen();

    expect(screen.getByText(i18n.t('recipe.source.license', { license: CC }))).toBeTruthy();
    expect(screen.getByText(i18n.t('recipe.source.photo', { credit: `Ann, ${CC}` }))).toBeTruthy();
  });

  it('D1 · a step I replaced is in my handwriting', async () => {
    const copy = applyEdits(
      omelette,
      [
        {
          kind: 'replace',
          target: { kind: 'step', id: 'om-s1' },
          value: { kind: 'step', text: 'Миємо шпинат двічі' },
        },
      ],
      { id: MINE, authorId: 'local' },
    );
    useOwnRecipesStore.setState({ byId: { [MINE]: copy }, addedAt: { [MINE]: 1 } });
    useNotebookStore.setState({
      byRecipe: { [MINE]: { parentId: OMELETTE, snapshot: omelette, notes: [] } },
    });

    await renderScreen();

    expect(screen.getByTestId('recipe-step-handwritten-om-s1')).toBeTruthy();
    expect(screen.getByTestId('recipe-step-original-om-s1')).toBeTruthy();
    expect(screen.queryByTestId('recipe-step-handwritten-om-s3')).toBeNull();
  });
});
