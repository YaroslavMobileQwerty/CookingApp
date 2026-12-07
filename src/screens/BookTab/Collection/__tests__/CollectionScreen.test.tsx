import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import type { Recipe } from '~/domain/recipe/types';
import { CollectionScreen } from '~/screens/BookTab/Collection';
import { getRecipe } from '~/shared/api/recipes';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { useAuthGateStore } from '~/shared/store/authGate';
import { useCollectionsStore } from '~/shared/store/collections';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useSyncQueueStore } from '~/shared/store/syncQueue';
import { useToastStore } from '~/shared/store/toast';

const OMELETTE = 'ref-spinach-omelette';
const MINE = 'own-borscht';
const EXTRA = 'own-pie';
const COLLECTION = 'c1';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  replace: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ id: 'c1' }),
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

let omelette: Recipe;

const own = (id: string, title: string): Recipe => ({
  ...omelette,
  id,
  title,
  authorId: 'local',
  source: { type: 'manual' },
});

// The saved recipes come from the reference set, so the list is ready once the omelette is.
const renderScreen = async (readyTestID = `collection-recipe-${OMELETTE}`) => {
  await render(
    <GestureHandlerRootView>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}
      >
        <CollectionScreen />
      </QueryClientProvider>
    </GestureHandlerRootView>,
  );
  await screen.findByTestId(readyTestID);
};

const recipeOrder = () => useCollectionsStore.getState().byId[COLLECTION]?.recipeIds;

describe('CollectionScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
    const recipe = await getRecipe(OMELETTE, 'uk');
    if (!recipe) throw new Error('No reference omelette');
    omelette = recipe;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useSavedRecipesStore.setState({ byId: { [OMELETTE]: 1 } });
    useOwnRecipesStore.setState({
      byId: { [MINE]: own(MINE, 'Борщ бабусі'), [EXTRA]: own(EXTRA, 'Пиріг') },
      addedAt: { [MINE]: 2, [EXTRA]: 3 },
    });
    useCollectionsStore.setState({
      byId: {
        [COLLECTION]: {
          id: COLLECTION,
          name: 'На свята',
          recipeIds: [OMELETTE, MINE],
          createdAt: 1,
        },
      },
    });
    useSyncQueueStore.setState({ entries: [] });
    useAuthStore.setState({ user: null });
    useAuthGateStore.setState({ request: null });
  });

  afterEach(flushDelayedWrites);

  it('H2 · lists the recipes of the collection in its order', async () => {
    await renderScreen();

    expect(screen.getAllByText('На свята').length).toBeGreaterThan(0);
    expect(screen.getByTestId('collection-count')).toHaveTextContent('2 рецепти');
    const cards = screen.getAllByTestId(/^collection-recipe-/).map(card => card.props.testID);
    expect(cards).toEqual([`collection-recipe-${OMELETTE}`, `collection-recipe-${MINE}`]);

    await fireEvent.press(screen.getByTestId(`collection-recipe-${MINE}`));
    expect(track).toHaveBeenCalledWith('book_recipe_tapped', {
      recipe_id: MINE,
      section: 'collection',
      position: 1,
    });
  });

  it('H2 · a swipe takes the recipe out of the collection and «Скасувати» puts it back', async () => {
    await renderScreen();

    await fireEvent(
      screen.getByTestId(`collection-swipe-${OMELETTE}-content`),
      'accessibilityAction',
      {
        nativeEvent: { actionName: 'delete' },
      },
    );

    expect(recipeOrder()).toEqual([MINE]);
    expect(useSavedRecipesStore.getState().byId[OMELETTE]).toBe(1);
    expect(track).toHaveBeenCalledWith('collection_recipe_removed', {
      collection_id: COLLECTION,
      recipe_id: OMELETTE,
    });

    await act(() => useToastStore.getState().action?.onPress());
    expect(recipeOrder()).toEqual([OMELETTE, MINE]);
  });

  it('H2 · «Додати рецепти» offers only what is not in the collection yet', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('collection-add'));
    expect(screen.queryByTestId(`add-recipe-check-${MINE}`)).toBeNull();
    await fireEvent.press(screen.getByTestId(`add-recipe-check-${EXTRA}`));
    await fireEvent.press(screen.getByTestId('add-recipes-submit'));

    expect(recipeOrder()).toEqual([OMELETTE, MINE, EXTRA]);
    expect(track).toHaveBeenCalledWith('collection_recipe_added', {
      collection_id: COLLECTION,
      recipe_id: EXTRA,
      source: 'collection',
    });
  });

  it('H2 · «⋯» → «Перейменувати»', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('collection-more'));
    await fireEvent.press(screen.getByTestId('collection-menu-rename'));
    await fireEvent.changeText(screen.getByTestId('collection-name-input'), 'Новорічне');
    await fireEvent.press(screen.getByTestId('collection-name-submit'));

    expect(useCollectionsStore.getState().byId[COLLECTION]?.name).toBe('Новорічне');
    expect(track).toHaveBeenCalledWith('collection_renamed', { collection_id: COLLECTION });
  });

  it('H2 · «⋯» → «Змінити обкладинку» from a recipe', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('collection-more'));
    await fireEvent.press(screen.getByTestId('collection-menu-cover'));
    await fireEvent.press(screen.getByTestId(`cover-recipe-${MINE}`));

    expect(useCollectionsStore.getState().byId[COLLECTION]?.cover).toEqual({
      kind: 'recipe',
      recipeId: MINE,
    });
    expect(track).toHaveBeenCalledWith('collection_cover_changed', {
      collection_id: COLLECTION,
      media_source: 'recipe',
    });
  });

  it('H2 · «Поділитись» asks a guest to sign in first', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('collection-more'));
    await fireEvent.press(screen.getByTestId('collection-menu-share'));

    expect(useAuthGateStore.getState().request?.action).toBe('collection_share');
  });

  it('H2 · deleting the collection asks first and keeps the recipes in the book', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('collection-more'));
    await fireEvent.press(screen.getByTestId('collection-menu-delete'));
    expect(useCollectionsStore.getState().byId[COLLECTION]).toBeDefined();

    await fireEvent.press(screen.getByTestId('collection-delete-confirm'));

    expect(useCollectionsStore.getState().byId[COLLECTION]).toBeUndefined();
    expect(useOwnRecipesStore.getState().byId[MINE]).toBeDefined();
    expect(track).toHaveBeenCalledWith('collection_deleted', {
      collection_id: COLLECTION,
      recipes_count: 2,
    });
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('H2 · an empty collection offers to add recipes', async () => {
    useCollectionsStore.setState({
      byId: { [COLLECTION]: { id: COLLECTION, name: 'Порожня', recipeIds: [], createdAt: 1 } },
    });
    await renderScreen('collection-empty');

    expect(screen.queryByTestId('collection-add')).toBeNull();
  });

  it('H2 · a collection that is gone says so', async () => {
    useCollectionsStore.setState({ byId: {} });
    await render(
      <QueryClientProvider client={new QueryClient()}>
        <CollectionScreen />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId('collection-missing')).toBeTruthy();
  });
});
