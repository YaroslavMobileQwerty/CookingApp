import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { applyEdits } from '~/domain/notebook/applyEdits';
import type { Recipe } from '~/domain/recipe/types';
import { RecipeScreen } from '~/screens/RecipeScreens/Recipe';
import * as recipesApi from '~/shared/api/recipes';
import { getRecipe } from '~/shared/api/recipes';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useCollectionsStore } from '~/shared/store/collections';
import { useDraftsStore } from '~/shared/store/drafts';
import { useNotebookStore } from '~/shared/store/notebook';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useReportStore } from '~/shared/store/report';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useSyncQueueStore } from '~/shared/store/syncQueue';
import { useToastStore } from '~/shared/store/toast';

const OMELETTE = 'ref-spinach-omelette';
const MINE = 'own-omelette';
const COPY = 'own-omelette-copy';

const mockRouter = {
  back: jest.fn(),
  push: jest.fn(),
  navigate: jest.fn(),
  replace: jest.fn(),
  canGoBack: jest.fn(() => true),
};
let mockParams: Record<string, string> = { id: OMELETTE };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));
jest.mock('~/shared/services/haptics', () => ({
  feedback: jest.fn(),
  startAlarmVibration: jest.fn(),
  stopAlarmVibration: jest.fn(),
  reminderVibration: jest.fn(),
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

const openMenu = async () => {
  await fireEvent.press(screen.getByTestId('recipe-more'));
};

describe('RecipeScreen · book actions', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
    const recipe = await getRecipe(OMELETTE, 'uk');
    if (!recipe) throw new Error('No reference omelette');
    omelette = recipe;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { id: OMELETTE };
    useSavedRecipesStore.setState({ byId: {} });
    useOwnRecipesStore.setState({ byId: {}, addedAt: {} });
    useNotebookStore.setState({ byRecipe: {} });
    useCollectionsStore.setState({ byId: {} });
    useDraftsStore.setState({ byId: {} });
    useSyncQueueStore.setState({ entries: [] });
  });

  afterEach(flushDelayedWrites);

  it('D1 · «Закладка» saves to the book and the toast leads to a collection', async () => {
    useCollectionsStore.setState({
      byId: { c1: { id: 'c1', name: 'На свята', recipeIds: [], createdAt: 1 } },
    });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('recipe-bookmark'));

    expect(useSavedRecipesStore.getState().byId[OMELETTE]).toBeDefined();
    expect(track).toHaveBeenCalledWith('recipe_saved', { recipe_id: OMELETTE, source: 'recipe' });
    expect(useToastStore.getState().message).toBe(i18n.t('recipe.savedToast'));

    await act(() => useToastStore.getState().action?.onPress());
    await fireEvent.press(screen.getByTestId('collection-picker-c1'));
    expect(useCollectionsStore.getState().byId.c1?.recipeIds).toEqual([OMELETTE]);
    expect(track).toHaveBeenCalledWith('collection_recipe_added', {
      collection_id: 'c1',
      recipe_id: OMELETTE,
      source: 'recipe_toast',
    });

    await fireEvent.press(screen.getByTestId('recipe-bookmark'));
    expect(useSavedRecipesStore.getState().byId[OMELETTE]).toBeUndefined();
    expect(track).toHaveBeenCalledWith('recipe_unsaved', { recipe_id: OMELETTE, source: 'recipe' });
  });

  it('D1 · «⋯» on someone else’s recipe: share and collection only; a new collection saves it', async () => {
    await renderScreen();

    await openMenu();
    expect(track).toHaveBeenCalledWith('recipe_menu_opened', { recipe_id: OMELETTE });
    expect(screen.getByTestId('recipe-menu-share')).toBeTruthy();
    expect(screen.queryByTestId('recipe-menu-edit')).toBeNull();
    expect(screen.queryByTestId('recipe-menu-delete')).toBeNull();

    await fireEvent.press(screen.getByTestId('recipe-menu-collection'));
    await fireEvent.press(screen.getByTestId('collection-picker-new'));
    await fireEvent.changeText(screen.getByTestId('collection-picker-name'), 'Сніданки');
    await fireEvent.press(screen.getByTestId('collection-picker-create'));

    const [collection] = Object.values(useCollectionsStore.getState().byId);
    expect(collection?.recipeIds).toEqual([OMELETTE]);
    expect(useSavedRecipesStore.getState().byId[OMELETTE]).toBeDefined();
    expect(track).toHaveBeenCalledWith('collection_created', { source: 'picker' });
  });

  it('D1 · «⋯» starts cooking, adds to shopping and opens the notebook', async () => {
    await renderScreen();

    await openMenu();
    await fireEvent.press(screen.getByTestId('recipe-menu-start'));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/cook/prep/[recipeId]',
      params: { recipeId: OMELETTE },
    });

    await openMenu();
    await fireEvent.press(screen.getByTestId('recipe-menu-shopping'));
    expect(track).toHaveBeenCalledWith(
      'shopping_items_added',
      expect.objectContaining({ source: 'recipe_menu', recipe_id: OMELETTE }),
    );

    await openMenu();
    await fireEvent.press(screen.getByTestId('recipe-menu-notebook'));
    expect(track).toHaveBeenCalledWith('notebook_opened', {
      recipe_id: OMELETTE,
      source: 'recipe_menu',
    });
  });

  it('I6 · a recipe that ships with the app has no «Поскаржитись»', async () => {
    await renderScreen();

    await openMenu();
    expect(screen.queryByTestId('recipe-menu-report')).toBeNull();
  });

  it('I6 · «Поскаржитись» on someone else’s recipe opens the report for it', async () => {
    const id = '7d0c6c1e-4d55-4c43-9a4b-5d9a1f0e2b11';
    const authorId = '2f3e9a10-6b7c-4d8e-9f01-23456789abcd';
    const actual = recipesApi.getRecipe;
    const getRecipeSpy = jest.spyOn(recipesApi, 'getRecipe');
    getRecipeSpy.mockImplementation(async (wanted, locale) =>
      wanted === id ? { ...omelette, id, authorId } : actual(wanted, locale),
    );
    mockParams = { id };
    useReportStore.setState({ target: null, onBlocked: null });
    await renderScreen();

    await openMenu();
    await fireEvent.press(screen.getByTestId('recipe-menu-report'));

    expect(track).toHaveBeenCalledWith('report_opened', { target_kind: 'recipe', target_id: id });
    expect(useReportStore.getState().target).toEqual({ kind: 'recipe', id, userId: authorId });
    getRecipeSpy.mockRestore();
  });

  describe('my recipe', () => {
    beforeEach(() => {
      mockParams = { id: MINE };
      useOwnRecipesStore.setState({
        byId: { [MINE]: { ...omelette, id: MINE, authorId: 'local', title: 'Мій омлет' } },
        addedAt: { [MINE]: 1 },
      });
    });

    it('D1 · has no bookmark; «⋯» can edit, hide and delete it', async () => {
      await renderScreen();

      expect(screen.queryByTestId('recipe-bookmark')).toBeNull();
      await openMenu();
      expect(screen.getByTestId('recipe-menu-edit')).toBeTruthy();
      expect(screen.getByTestId('recipe-menu-delete')).toBeTruthy();
      expect(screen.queryByTestId('recipe-menu-report')).toBeNull();
      // Mine is edited, not rewritten.
      expect(screen.queryByTestId('recipe-menu-notebook')).toBeNull();
      expect(screen.getByTestId('recipe-menu-start')).toBeTruthy();
    });

    it('D1 · «Зробити приватним» with «Скасувати»; a private recipe cannot be shared', async () => {
      await renderScreen();

      await openMenu();
      await fireEvent.press(screen.getByTestId('recipe-menu-visibility'));

      expect(useOwnRecipesStore.getState().byId[MINE]?.visibility).toBe('private');
      expect(track).toHaveBeenCalledWith('recipe_visibility_changed', {
        recipe_id: MINE,
        visibility: 'private',
      });
      expect(useToastStore.getState().message).toBe(i18n.t('recipe.visibilityToast.private'));
      expect(screen.getByText(i18n.t('recipe.menu.privateHint'))).toBeTruthy();

      await act(() => useToastStore.getState().action?.onPress());
      expect(useOwnRecipesStore.getState().byId[MINE]?.visibility).toBe('public');
    });

    it('D1 · «Редагувати» opens the editor on a draft of this recipe', async () => {
      await renderScreen();

      await openMenu();
      await fireEvent.press(screen.getByTestId('recipe-menu-edit'));

      expect(useDraftsStore.getState().byId[MINE]).toBeDefined();
      expect(track).toHaveBeenCalledWith('recipe_edit_opened', { recipe_id: MINE });
      expect(mockRouter.push).toHaveBeenCalled();
    });

    it('D1 · the pen edits it in E2 instead of rewriting it into a copy', async () => {
      await renderScreen();

      await fireEvent.press(screen.getByTestId('recipe-notebook'));

      expect(useDraftsStore.getState().byId[MINE]).toBeDefined();
      expect(track).toHaveBeenCalledWith('recipe_edit_opened', { recipe_id: MINE });
      expect(track).not.toHaveBeenCalledWith('notebook_opened', expect.anything());
      expect(mockRouter.push).not.toHaveBeenCalledWith(
        expect.objectContaining({ pathname: '/recipe/[id]/notebook' }),
      );
    });

    it('D1 · «Видалити» asks first, then the recipe leaves the book', async () => {
      await renderScreen();

      await openMenu();
      await fireEvent.press(screen.getByTestId('recipe-menu-delete'));
      expect(useOwnRecipesStore.getState().byId[MINE]).toBeDefined();

      await fireEvent.press(screen.getByTestId('recipe-delete-confirm'));

      expect(useOwnRecipesStore.getState().byId[MINE]).toBeUndefined();
      expect(track).toHaveBeenCalledWith('recipe_deleted', { recipe_id: MINE });
      expect(mockRouter.back).toHaveBeenCalled();
    });
  });

  describe('my rewritten recipe', () => {
    beforeEach(() => {
      mockParams = { id: COPY };
      const copy = applyEdits(
        omelette,
        [
          {
            kind: 'replace',
            target: { kind: 'ingredient', id: 'om-i1' },
            value: { kind: 'ingredient', name: 'Яйця', amount: 3, unit: 'pcs' },
          },
          { kind: 'strike', target: { kind: 'step', id: 'om-s2' } },
        ],
        { id: COPY, authorId: 'local' },
      );
      useOwnRecipesStore.setState({ byId: { [COPY]: copy }, addedAt: { [COPY]: 1 } });
      useNotebookStore.setState({
        byRecipe: {
          [COPY]: {
            parentId: OMELETTE,
            snapshot: omelette,
            notes: [
              {
                id: 'n1',
                recipeId: COPY,
                target: { kind: 'recipe' },
                text: 'На двох',
                createdAt: 1,
              },
            ],
          },
        },
      });
    });

    it('D1 · the pen opens E8 with my edits', async () => {
      await renderScreen();

      await fireEvent.press(screen.getByTestId('recipe-notebook'));

      expect(track).toHaveBeenCalledWith('notebook_opened', { recipe_id: COPY, source: 'header' });
      expect(mockRouter.push).toHaveBeenCalledWith({
        pathname: '/recipe/[id]/notebook',
        params: { id: COPY },
      });
    });

    it('D1 · shows the print under my edits, the note and «за рецептом …»', async () => {
      await renderScreen();

      expect(screen.getByTestId('recipe-attribution')).toHaveTextContent(
        i18n.t('recipe.basedOn', { title: omelette.title }),
      );
      expect(screen.getByText('Яйця 4 шт')).toBeTruthy();
      expect(screen.getByTestId('recipe-note')).toHaveTextContent('На двох');
      expect(screen.queryByTestId('recipe-menu-edit')).toBeNull();

      await fireEvent.press(screen.getByTestId('recipe-note'));
      expect(track).toHaveBeenCalledWith('notebook_opened', { recipe_id: COPY, source: 'note' });
      expect(mockRouter.push).toHaveBeenCalledWith({
        pathname: '/recipe/[id]/notebook',
        params: { id: COPY, focus: 'note:title' },
      });
    });

    it('D1 · «Показати оригінал» swaps to the print and back', async () => {
      await renderScreen();

      await fireEvent.press(screen.getByTestId('recipe-original-toggle'));
      expect(track).toHaveBeenCalledWith('notebook_original_toggled', {
        recipe_id: COPY,
        shown: true,
      });
      expect(screen.getByLabelText('Яйця, 4 шт')).toBeTruthy();
      expect(screen.queryByTestId('recipe-note')).toBeNull();
    });

    it('D1 · «за рецептом …» opens the original', async () => {
      await renderScreen();

      await fireEvent.press(screen.getByTestId('recipe-attribution'));

      expect(track).toHaveBeenCalledWith('recipe_original_opened', {
        recipe_id: COPY,
        parent_recipe_id: OMELETTE,
      });
      await screen.findByTestId('recipe-title');
      expect(mockRouter.push).toHaveBeenCalledWith({
        pathname: '/recipe/[id]',
        params: { id: OMELETTE },
      });
    });

    it('D1 · «за рецептом …» says so when the original is gone', async () => {
      const actual = recipesApi.getRecipe;
      const getRecipeSpy = jest.spyOn(recipesApi, 'getRecipe');
      getRecipeSpy.mockImplementation(async (wanted, locale) =>
        wanted === OMELETTE ? null : actual(wanted, locale),
      );
      await renderScreen();

      await fireEvent.press(screen.getByTestId('recipe-attribution'));

      expect(track).toHaveBeenCalledWith('recipe_original_opened', {
        recipe_id: COPY,
        parent_recipe_id: OMELETTE,
      });
      expect(useToastStore.getState().message).toBe(i18n.t('recipe.originalUnavailable'));
      expect(mockRouter.push).not.toHaveBeenCalled();
      getRecipeSpy.mockRestore();
    });

    it('D1 · my replaced row is in handwriting over the struck print', async () => {
      await renderScreen();

      expect(screen.getByTestId('recipe-ingredient-original-om-i1')).toBeTruthy();
      expect(screen.getByTestId('recipe-step-struck-om-s2')).toBeTruthy();

      await fireEvent.press(screen.getByTestId('recipe-original-toggle'));

      expect(screen.queryByTestId('recipe-ingredient-original-om-i1')).toBeNull();
    });
  });
});
