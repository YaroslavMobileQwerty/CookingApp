import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { Recipe } from '~/domain/recipe/types';
import { BookScreen } from '~/screens/BookTab/Book';
import { getRecipe } from '~/shared/api/recipes';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useCollectionsStore } from '~/shared/store/collections';
import { useDraftsStore } from '~/shared/store/drafts';
import { useHistoryStore } from '~/shared/store/history';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useRecipeCreateStore } from '~/shared/store/recipeCreate';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useSyncQueueStore } from '~/shared/store/syncQueue';
import { useToastStore } from '~/shared/store/toast';

const OMELETTE = 'ref-spinach-omelette';
const MINE = 'own-borscht';
const REWRITTEN = 'own-omelette-copy';

const mockRouter = { push: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));

let omelette: Recipe;

const own = (id: string, title: string, source: Recipe['source']): Recipe => ({
  ...omelette,
  id,
  title,
  authorId: 'local',
  source,
});

const renderScreen = async () => {
  await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}
    >
      <BookScreen />
    </QueryClientProvider>,
  );
  await screen.findByTestId('book-count');
};

describe('BookScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
    const recipe = await getRecipe(OMELETTE, 'uk');
    if (!recipe) throw new Error('No reference omelette');
    omelette = recipe;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useSavedRecipesStore.setState({ byId: { [OMELETTE]: 100 } });
    useOwnRecipesStore.setState({
      byId: {
        [MINE]: own(MINE, 'Борщ бабусі', { type: 'manual' }),
        [REWRITTEN]: own(REWRITTEN, 'Мій омлет', { type: 'fork', parentRecipeId: OMELETTE }),
      },
      addedAt: { [MINE]: 300, [REWRITTEN]: 200 },
    });
    useCollectionsStore.setState({ byId: {} });
    useDraftsStore.setState({ byId: {} });
    useHistoryStore.setState({ entries: [] });
    useSyncQueueStore.setState({ entries: [] });
    useToastStore.setState({ message: null, action: null });
  });

  afterEach(flushDelayedWrites);

  it('H1 · «Усі» first holds the whole book; «Мої» narrows it', async () => {
    await renderScreen();

    expect(screen.getByText('3 рецепти')).toBeTruthy();
    expect(screen.getByTestId('book-section-all').props.accessibilityState).toMatchObject({
      selected: true,
    });
    // In «Усі» each recipe says by hand where it came from.
    expect(screen.getByTestId(`book-recipe-${MINE}-mark`)).toHaveTextContent('моє');
    expect(screen.getByTestId(`book-recipe-${OMELETTE}-mark`)).toHaveTextContent('збережено');
    expect(screen.getByTestId(`book-recipe-${REWRITTEN}-mark`)).toHaveTextContent('переписано');

    await fireEvent.press(screen.getByTestId('book-section-mine'));
    expect(screen.getByTestId(`book-recipe-${MINE}`)).toBeTruthy();
    expect(screen.queryByTestId(`book-recipe-${MINE}-mark`)).toBeNull();
    expect(screen.queryByTestId(`book-recipe-${OMELETTE}`)).toBeNull();
    expect(screen.queryByTestId(`book-recipe-${REWRITTEN}`)).toBeNull();
  });

  it('H1 · «+ Колекція» closes the row of tabs; no shelf without collections', async () => {
    await renderScreen();

    const create = screen.getByTestId('book-collection-create');
    expect(create.props.accessibilityRole).toBe('button');
    expect(screen.getByTestId('book-tabs')).toBeTruthy();
    expect(screen.queryByTestId('book-shelf')).toBeNull();
  });

  it('H1 · a collection on the shelf opens H2', async () => {
    useCollectionsStore.setState({
      byId: { c1: { id: 'c1', name: 'Сніданки', recipeIds: [MINE], createdAt: 1 } },
    });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('book-collection-c1'));

    expect(screen.getByLabelText('Сніданки, 1 рецепт')).toBeTruthy();
    expect(track).toHaveBeenCalledWith('collection_opened', {
      collection_id: 'c1',
      source: 'book',
    });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/book/collection/[id]',
      params: { id: 'c1' },
    });
  });

  it('H1 · «+» opens E1', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('book-add-recipe'));

    expect(useRecipeCreateStore.getState().source).toBe('book');
  });

  it('H1 · an empty book says so in «Усі» and offers to write the first recipe', async () => {
    useOwnRecipesStore.setState({ byId: {}, addedAt: {} });
    useSavedRecipesStore.setState({ byId: {} });
    await renderScreen();

    expect(screen.getByTestId('book-empty-all')).toBeTruthy();
    expect(screen.getByText(i18n.t('book.empty.write'))).toBeTruthy();
  });

  it('H1 · «Розділи» switch the list and are reported', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('book-section-saved'));
    expect(screen.getByTestId(`book-recipe-${OMELETTE}`)).toBeTruthy();
    expect(track).toHaveBeenCalledWith('book_section_changed', { section: 'saved' });

    await fireEvent.press(screen.getByTestId('book-section-rewritten'));
    expect(screen.getByTestId(`book-recipe-${REWRITTEN}`)).toBeTruthy();
  });

  it('H1 · a recipe card opens D1', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('book-section-saved'));

    await fireEvent.press(screen.getByTestId(`book-recipe-${OMELETTE}`));

    expect(track).toHaveBeenCalledWith('book_recipe_tapped', {
      recipe_id: OMELETTE,
      section: 'saved',
      position: 0,
    });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: OMELETTE },
    });
  });

  it('H1 · «Поле пошуку» filters by title and offers to clear when nothing matches', async () => {
    jest.useFakeTimers();
    await renderScreen();

    await fireEvent.changeText(screen.getByTestId('book-search'), 'борщ');
    expect(screen.getByTestId(`book-recipe-${MINE}`)).toBeTruthy();
    await act(() => jest.advanceTimersByTime(600));
    expect(track).toHaveBeenCalledWith('book_searched', { query_length: 4, results_count: 1 });

    await fireEvent.changeText(screen.getByTestId('book-search'), 'піца');
    expect(screen.getByTestId('book-no-results')).toBeTruthy();
    await fireEvent.press(screen.getByText(i18n.t('book.empty.clearSearch')));
    expect(screen.getByTestId(`book-recipe-${MINE}`)).toBeTruthy();
    jest.useRealTimers();
  });

  it('H1 · «Прибрати з книги» acts at once and «Скасувати» brings the recipe back', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('book-section-saved'));

    await fireEvent(screen.getByTestId(`book-recipe-${OMELETTE}`), 'longPress');
    expect(track).toHaveBeenCalledWith('book_recipe_menu_opened', {
      recipe_id: OMELETTE,
      section: 'saved',
    });
    await fireEvent.press(screen.getByTestId('book-menu-unsave'));

    expect(useSavedRecipesStore.getState().byId[OMELETTE]).toBeUndefined();
    expect(track).toHaveBeenCalledWith('recipe_unsaved', { recipe_id: OMELETTE, source: 'book' });
    expect(useToastStore.getState().message).toBe(i18n.t('book.unsaved'));

    await act(() => useToastStore.getState().action?.onPress());
    expect(useSavedRecipesStore.getState().byId[OMELETTE]).toBe(100);
  });

  it('H1 · deleting my recipe asks first', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('book-section-mine'));

    await fireEvent(screen.getByTestId(`book-recipe-${MINE}`), 'longPress');
    await fireEvent.press(screen.getByTestId('book-menu-delete'));
    expect(useOwnRecipesStore.getState().byId[MINE]).toBeDefined();

    await fireEvent.press(screen.getByTestId('book-delete-confirm'));

    expect(useOwnRecipesStore.getState().byId[MINE]).toBeUndefined();
    expect(track).toHaveBeenCalledWith('recipe_deleted', { recipe_id: MINE });
    expect(screen.getByTestId('book-empty-mine')).toBeTruthy();
  });

  it('H1 · «Сортування» by name', async () => {
    useOwnRecipesStore.setState(state => ({
      byId: { ...state.byId, 'own-a': own('own-a', 'Апельсиновий пиріг', { type: 'manual' }) },
      addedAt: { ...state.addedAt, 'own-a': 1 },
    }));
    await renderScreen();
    await fireEvent.press(screen.getByTestId('book-section-mine'));

    await fireEvent.press(screen.getByTestId('book-sort'));
    await fireEvent.press(screen.getByTestId('book-sort-sheet-title'));

    expect(track).toHaveBeenCalledWith('book_sort_changed', { sort: 'title' });
    const titles = screen.getAllByTestId(/^book-recipe-/).map(card => card.props.testID as string);
    expect(titles).toEqual(['book-recipe-own-a', `book-recipe-${MINE}`]);
  });

  it('H1 · «+ Колекція» creates one, and the menu adds a recipe to it', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('book-collection-create'));
    await fireEvent.changeText(screen.getByTestId('collection-name-input'), 'На свята');
    await fireEvent.press(screen.getByTestId('collection-name-submit'));

    expect(track).toHaveBeenCalledWith('collection_created', { source: 'book' });
    const [collection] = Object.values(useCollectionsStore.getState().byId);
    expect(collection?.name).toBe('На свята');

    await fireEvent(screen.getByTestId(`book-recipe-${MINE}`), 'longPress');
    await fireEvent.press(screen.getByTestId('book-menu-collection'));
    await fireEvent.press(screen.getByTestId(`collection-picker-${collection?.id}`));

    expect(useCollectionsStore.getState().byId[collection?.id ?? '']?.recipeIds).toEqual([MINE]);
    expect(track).toHaveBeenCalledWith('collection_recipe_added', {
      collection_id: collection?.id,
      recipe_id: MINE,
      source: 'book',
    });

    await fireEvent.press(screen.getByTestId(`book-collection-${collection?.id}`));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/book/collection/[id]',
      params: { id: collection?.id },
    });
  });

  it('H1 · an empty section offers its next step', async () => {
    useOwnRecipesStore.setState({ byId: {}, addedAt: {} });
    const openRecipeCreate = jest.spyOn(useRecipeCreateStore.getState(), 'open');
    await renderScreen();
    await fireEvent.press(screen.getByTestId('book-section-mine'));

    expect(screen.getByTestId('book-empty-mine')).toBeTruthy();
    await fireEvent.press(screen.getByText(i18n.t('book.empty.write')));
    expect(track).toHaveBeenCalledWith('empty_state_cta_tapped', {
      screen: 'H1',
      cta: 'write_first',
    });
    expect(openRecipeCreate).toHaveBeenCalledWith('book');

    await fireEvent.press(screen.getByTestId('book-section-rewritten'));
    await fireEvent.press(screen.getByText(i18n.t('book.empty.find')));
    expect(mockRouter.navigate).toHaveBeenCalledWith('/search');
  });

  it('H1 · no «Нещодавно готували» before the first cooking', async () => {
    await renderScreen();

    expect(screen.queryByTestId('book-recent')).toBeNull();
  });

  it('H1 · «Нещодавно готували» shows each recipe once and opens D1', async () => {
    const cooked = (id: string, recipeId: string, cookedAt: number) => ({
      id,
      sessionId: id,
      recipeId,
      title: 'Борщ бабусі',
      servings: 2,
      cookedAt,
      elapsedSec: 600,
    });
    const now = Date.now();
    useHistoryStore.setState({
      entries: [cooked('a', MINE, now), cooked('b', MINE, now - 1000)],
    });
    await renderScreen();

    expect(screen.getByLabelText('Борщ бабусі, сьогодні')).toBeTruthy();
    await fireEvent.press(screen.getByTestId(`book-recent-${MINE}`));

    expect(track).toHaveBeenCalledWith('book_recipe_tapped', {
      recipe_id: MINE,
      section: 'history',
      position: 0,
    });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: MINE },
    });

    await fireEvent.press(screen.getByTestId('book-history'));

    expect(track).toHaveBeenCalledWith('history_opened');
    expect(mockRouter.push).toHaveBeenCalledWith('/book/history');
  });
});
