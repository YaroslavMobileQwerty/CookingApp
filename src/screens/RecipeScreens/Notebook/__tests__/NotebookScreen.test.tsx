import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { recipe, step, timerStep } from '~/domain/recipe/__tests__/fixtures';
import type { Recipe } from '~/domain/recipe/types';
import { NotebookScreen } from '~/screens/RecipeScreens/Notebook';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { useNotebookStore } from '~/shared/store/notebook';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { usePreferencesStore } from '~/shared/store/preferences';
import { EMPTY_TASTES } from '~/domain/tastes/tastes';

const mockRouter = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };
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

const ORIGINAL: Recipe = recipe(
  'r1',
  [
    timerStep('boil', 600, { title: 'Варити', text: 'Варити пасту' }),
    step('mix', { title: 'Змішати', text: 'Змішати з соусом', dependsOn: ['boil'] }),
  ],
  {
    title: 'Паста',
    authorId: 'someone',
    ingredients: [
      { id: 'pasta', name: 'Паста', amount: 200, unit: 'g', optional: false },
      { id: 'salt', name: 'Сіль', amount: null, unit: 'toTaste', optional: false },
    ],
  },
);

let mockParams: Record<string, string> = { id: 'r1' };

const renderScreen = async () => {
  await render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
        })
      }
    >
      <NotebookScreen />
    </QueryClientProvider>,
  );
  await screen.findByTestId('notebook-save');
};

const copies = () =>
  Object.values(useOwnRecipesStore.getState().byId).filter(item => item.id !== 'r1');

describe('NotebookScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useOwnRecipesStore.setState({ byId: { r1: ORIGINAL } });
    useNotebookStore.setState({ byRecipe: {} });
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });
    usePreferencesStore.setState({ tastes: { ...EMPTY_TASTES, units: 'metric' } });
  });

  it('E8 · «Зберегти в мою книгу» waits for the first edit', async () => {
    await renderScreen();

    expect(screen.getByTestId('notebook-save')).toBeDisabled();
    expect(screen.getByTestId('notebook-undo')).toBeDisabled();
  });

  it('E8 · «Закреслити» crosses an ingredient out', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('ingredient-salt'));
    expect(screen.getByTestId('ingredient-salt-actions')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('ingredient-salt-strike'));

    expect(track).toHaveBeenCalledWith('notebook_edit_made', {
      kind: 'strike',
      target: 'ingredient',
    });
    expect(screen.getByTestId('notebook-save')).toBeEnabled();
  });

  it('E8 · «Замінити» on a step writes the new text and minutes', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('step-boil'));
    await fireEvent.press(screen.getByTestId('step-boil-replace'));
    expect(track).toHaveBeenCalledWith('notebook_edit_made', { kind: 'replace', target: 'step' });
    expect(screen.getByTestId('step-boil-editor-text').props.value).toBe('Варити пасту');
    expect(screen.getByTestId('step-boil-editor-minutes').props.value).toBe('10');

    await fireEvent.changeText(screen.getByTestId('step-boil-editor-text'), 'Варити 8 хв');
    await fireEvent.changeText(screen.getByTestId('step-boil-editor-minutes'), '8');
    await fireEvent.press(screen.getByTestId('step-boil-editor-done'));

    expect(screen.getByText('Варити 8 хв · 8 хв')).toBeTruthy();
  });

  it('E8 · «Готово» with the original value written back makes no edit', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('ingredient-pasta'));
    await fireEvent.press(screen.getByTestId('ingredient-pasta-replace'));
    await fireEvent.press(screen.getByTestId('ingredient-pasta-editor-done'));

    expect(screen.queryByTestId('ingredient-pasta-handwritten')).toBeNull();
    expect(screen.getByTestId('notebook-save')).toBeDisabled();
  });

  it('E8 · «Скасувати» under the field leaves the row as it was', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('title'));
    await fireEvent.press(screen.getByTestId('title-replace'));
    await fireEvent.press(screen.getByTestId('title-editor-cancel'));

    expect(track).toHaveBeenCalledWith('notebook_edit_reverted', {
      kind: 'replace',
      target: 'title',
    });
    expect(screen.queryByTestId('title-editor')).toBeNull();
    expect(screen.getByTestId('notebook-save')).toBeDisabled();
  });

  it('E8 · «Нотатка» writes in the margin, and the note can be put back', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('title'));
    await fireEvent.press(screen.getByTestId('title-note-add'));
    await fireEvent.changeText(screen.getByTestId('title-editor-note'), 'на двох');
    await fireEvent.press(screen.getByTestId('title-editor-done'));
    expect(screen.getByText('на двох')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('title-note'));
    await fireEvent.press(screen.getByTestId('title-note-revert'));

    expect(screen.queryByText('на двох')).toBeNull();
    expect(track).toHaveBeenCalledWith('notebook_edit_reverted', { kind: 'note', target: 'title' });
  });

  it('E8 · «Дописати інгредієнт» adds a handwritten row', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('notebook-add-ingredient'));
    expect(track).toHaveBeenCalledWith('notebook_edit_made', { kind: 'add', target: 'ingredient' });
    await fireEvent.changeText(screen.getByTestId('ingredient-new-editor-name'), 'Пармезан');
    await fireEvent.changeText(screen.getByTestId('ingredient-new-editor-amount'), '30');
    await fireEvent.press(screen.getByTestId('ingredient-new-editor-done'));

    expect(screen.getByText('Пармезан · 30 г')).toBeTruthy();
  });

  it('E8 · «Назад» and «Вперед» undo and redo the last edit', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('ingredient-salt'));
    await fireEvent.press(screen.getByTestId('ingredient-salt-strike'));

    await fireEvent.press(screen.getByTestId('notebook-undo'));
    expect(track).toHaveBeenCalledWith('notebook_undo_tapped', { direction: 'undo' });
    expect(screen.getByTestId('notebook-save')).toBeDisabled();

    await fireEvent.press(screen.getByTestId('notebook-redo'));
    expect(screen.getByTestId('notebook-save')).toBeEnabled();
  });

  it('E8 · «Показати оригінал» hides the handwriting for a while', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('notebook-add-ingredient'));
    await fireEvent.changeText(screen.getByTestId('ingredient-new-editor-name'), 'Пармезан');
    await fireEvent.changeText(screen.getByTestId('ingredient-new-editor-amount'), '30');
    await fireEvent.press(screen.getByTestId('ingredient-new-editor-done'));

    await fireEvent.press(screen.getByTestId('notebook-original'));
    expect(screen.queryByText('Пармезан · 30 г')).toBeNull();
    expect(track).toHaveBeenCalledWith('notebook_original_toggled', {
      recipe_id: 'r1',
      shown: true,
    });

    await fireEvent.press(screen.getByTestId('notebook-original'));
    expect(screen.getByText('Пармезан · 30 г')).toBeTruthy();
  });

  it('E8 · «Зберегти в мою книгу» makes my copy and opens it', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('ingredient-salt'));
    await fireEvent.press(screen.getByTestId('ingredient-salt-strike'));

    await act(async () => {
      fireEvent.press(screen.getByTestId('notebook-save'));
    });

    const [copy] = copies();
    expect(copy).toMatchObject({
      authorId: 'u1',
      source: { type: 'fork', parentRecipeId: 'r1' },
      ingredients: [{ id: 'pasta' }],
    });
    expect(track).toHaveBeenCalledWith('notebook_saved', {
      parent_recipe_id: 'r1',
      edits_count: 1,
      notes_count: 0,
    });
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: copy?.id },
    });
  });

  it('E8 · «×» with unsaved edits asks, «Відкинути правки» leaves without a copy', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByTestId('ingredient-salt'));
    await fireEvent.press(screen.getByTestId('ingredient-salt-strike'));

    await fireEvent.press(screen.getByTestId('notebook-close'));
    await fireEvent.press(screen.getByTestId('notebook-close-discard'));

    expect(track).toHaveBeenCalledWith('notebook_closed', { choice: 'discard', edits_count: 1 });
    expect(mockRouter.back).toHaveBeenCalled();
    expect(copies()).toEqual([]);
  });

  it('E8 · opened from D1 on a row, that row is already selected', async () => {
    mockParams = { id: 'r1', focus: 'title' };
    await renderScreen();
    mockParams = { id: 'r1' };

    expect(screen.getByTestId('title-replace')).toBeTruthy();
  });

  it('E8 · «×» without edits just leaves', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('notebook-close'));

    expect(mockRouter.back).toHaveBeenCalled();
    expect(track).not.toHaveBeenCalledWith('notebook_closed', expect.anything());
  });
});
