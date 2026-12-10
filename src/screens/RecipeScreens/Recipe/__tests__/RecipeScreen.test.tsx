import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { RecipeScreen } from '~/screens/RecipeScreens/Recipe';
import { getRecipe } from '~/shared/api/recipes';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { useHomeChecksStore } from '~/shared/store/homeChecks';
import { useNotesStore } from '~/shared/store/notes';
import { useServingsStore } from '~/shared/store/servings';
import { useShoppingListStore } from '~/shared/store/shoppingList';
import { useSyncQueueStore } from '~/shared/store/syncQueue';
import { useToastStore } from '~/shared/store/toast';

const OMELETTE = 'ref-spinach-omelette';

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
jest.mock('~/shared/services/notifications', () => ({
  scheduleTimerNotification: jest.fn(),
  cancelTimerNotification: jest.fn(),
  scheduleReminderNotifications: jest.fn(),
  cancelReminderNotifications: jest.fn(),
  cancelAllCookingNotifications: jest.fn(),
  showOngoingTimers: jest.fn(),
  hideOngoingTimers: jest.fn(),
}));
jest.mock('~/shared/services/sound', () => ({
  configureSilentMode: jest.fn(),
  setAlarmQueue: jest.fn(),
  stopAlarm: jest.fn(),
  playOnce: jest.fn(),
}));
jest.mock('~/shared/services/haptics', () => ({
  feedback: jest.fn(),
  startAlarmVibration: jest.fn(),
  stopAlarmVibration: jest.fn(),
  reminderVibration: jest.fn(),
}));
jest.mock('~/shared/services/keepAwake', () => ({
  keepScreenOn: jest.fn(),
  releaseScreen: jest.fn(),
}));

const renderScreen = async () => {
  await render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, retry: false } } })}
    >
      <RecipeScreen />
    </QueryClientProvider>,
  );
};

const startSession = async (recipeId: string) => {
  const recipe = await getRecipe(recipeId, 'uk');
  if (!recipe) throw new Error(`No reference recipe ${recipeId}`);
  return useCookingSessionStore.getState().start({
    recipes: [{ recipe, servings: recipe.servings }],
    doneStepIds: [],
    checkedItems: 0,
    notificationsEnabled: false,
  });
};

describe('RecipeScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { id: OMELETTE };
    useServingsStore.setState({ byRecipe: {} });
    useHomeChecksStore.setState({ day: '', byRecipe: {} });
    useCookingSessionStore.getState().clear();
  });

  it('D1 · shows the title, the amounts for the servings and the short steps', async () => {
    await renderScreen();

    expect(await screen.findByTestId('recipe-title')).toHaveTextContent('Омлет зі шпинатом');
    expect(screen.getByLabelText('Яйця, 4 шт')).toBeTruthy();
    expect(screen.getByText('Миємо шпинат')).toBeTruthy();
    expect(screen.getByText('таймер 4 хв')).toBeTruthy();
    // The same label is also in the «⋯» menu.
    expect(screen.getAllByText(i18n.t('recipe.start')).length).toBeGreaterThan(0);
    expect(screen.getByTestId('recipe-start')).toBeTruthy();
  });

  it('D1 · «+» recounts the amounts and keeps the servings for F1', async () => {
    await renderScreen();
    await screen.findByTestId('recipe-title');

    await fireEvent.press(screen.getByLabelText(i18n.t('common.a11y.increase')));

    expect(useServingsStore.getState().byRecipe[OMELETTE]).toBe(3);
    expect(screen.getByLabelText('Яйця, 6 шт')).toBeTruthy();
    expect(track).toHaveBeenCalledWith('recipe_servings_changed', {
      recipe_id: OMELETTE,
      from: 2,
      to: 3,
    });
  });

  it('D1 · a tap on an ingredient marks it «є вдома»', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('recipe-ingredient-om-i1'));

    expect(screen.getByTestId('recipe-ingredient-om-i1').props.accessibilityState).toEqual({
      checked: true,
    });
    expect(track).toHaveBeenCalledWith('recipe_ingredient_checked', {
      recipe_id: OMELETTE,
      ingredient_id: 'om-i1',
      checked: true,
    });
  });

  it('D1 · the cart adds what is not at home to the shopping list', async () => {
    useShoppingListStore.setState({ items: {}, departmentByKey: {} });
    useSyncQueueStore.setState({ entries: [] });
    const recipe = await getRecipe(OMELETTE, 'uk');
    const total = recipe?.ingredients.length ?? 0;
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('recipe-ingredient-om-i1'));
    await fireEvent.press(screen.getByTestId('recipe-to-shopping'));

    const items = Object.values(useShoppingListStore.getState().items);
    expect(items).toHaveLength(total - 1);
    expect(items.every(item => item.sources[0]?.recipeId === OMELETTE)).toBe(true);
    expect(track).toHaveBeenCalledWith('shopping_items_added', {
      source: 'recipe',
      recipe_id: OMELETTE,
      items_count: total - 1,
    });
    expect(useToastStore.getState().action?.label).toBe('Відкрити');
    await act(() => useToastStore.getState().action?.onPress());
    expect(mockRouter.navigate).toHaveBeenCalledWith('/shopping');
  });

  it('D1 · the cart says so when everything is at home', async () => {
    useShoppingListStore.setState({ items: {}, departmentByKey: {} });
    const recipe = await getRecipe(OMELETTE, 'uk');
    await renderScreen();
    await screen.findByTestId('recipe-title');
    for (const ingredient of recipe?.ingredients ?? []) {
      await fireEvent.press(screen.getByTestId(`recipe-ingredient-${ingredient.id}`));
    }

    await fireEvent.press(screen.getByTestId('recipe-to-shopping'));

    expect(useShoppingListStore.getState().items).toEqual({});
    expect(useToastStore.getState().message).toBe('Усе вже є вдома');
    expect(track).not.toHaveBeenCalledWith('shopping_items_added', expect.anything());
  });

  it('D1 · a step row opens its full text; one row at a time', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('recipe-step-om-s1'));
    expect(screen.getByTestId('recipe-step-text-om-s1')).toBeTruthy();
    expect(track).toHaveBeenCalledWith('recipe_step_expanded', {
      recipe_id: OMELETTE,
      step_index: 0,
    });

    await fireEvent.press(screen.getByTestId('recipe-step-om-s2'));
    expect(screen.queryByTestId('recipe-step-text-om-s1')).toBeNull();
    expect(screen.getByTestId('recipe-step-text-om-s2')).toBeTruthy();
  });

  it('D1 · «Почати готувати» opens F1', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('recipe-start'));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/cook/prep/[recipeId]',
      params: { recipeId: OMELETTE },
    });
  });

  it('D1 · «Дописати своє» opens the notebook E8', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('recipe-notebook'));

    expect(track).toHaveBeenCalledWith('notebook_opened', {
      recipe_id: OMELETTE,
      source: 'header',
    });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]/notebook',
      params: { id: OMELETTE },
    });
  });

  it('D1 · while this recipe cooks, the button returns to F2', async () => {
    const sessionId = await startSession(OMELETTE);
    await renderScreen();

    expect(await screen.findByTestId('recipe-start')).toHaveTextContent(i18n.t('recipe.resume'));
    await fireEvent.press(screen.getByTestId('recipe-start'));

    expect(track).toHaveBeenCalledWith('cooking_resumed', {
      recipe_id: OMELETTE,
      source: 'recipe',
    });
    expect(mockRouter.navigate).toHaveBeenCalledWith({
      pathname: '/cook/[sessionId]',
      params: { sessionId },
    });
  });

  it('D1 · while another recipe cooks, the sheet offers to return or to end it first', async () => {
    const sessionId = await startSession('ref-pasta-navy');
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('recipe-start'));
    expect(track).toHaveBeenCalledWith('cooking_conflict_shown', {
      recipe_id: OMELETTE,
      active_recipe_id: 'ref-pasta-navy',
    });
    expect(screen.getByTestId('conflict-choose')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('conflict-replace'));
    await fireEvent.press(screen.getByTestId('conflict-confirm-replace'));

    expect(track).toHaveBeenCalledWith('cooking_conflict_resolved', { choice: 'replace' });
    expect(useCookingSessionStore.getState().session?.id).toBe(sessionId);
    expect(useCookingSessionStore.getState().session?.status).not.toBe('active');
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/cook/prep/[recipeId]',
      params: { recipeId: OMELETTE },
    });
  });

  it('D1 · «Повернутись до …» in the sheet opens the running cooking', async () => {
    const sessionId = await startSession('ref-pasta-navy');
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('recipe-start'));
    await fireEvent.press(screen.getByTestId('conflict-return'));

    expect(track).toHaveBeenCalledWith('cooking_conflict_resolved', { choice: 'return' });
    expect(mockRouter.navigate).toHaveBeenCalledWith({
      pathname: '/cook/[sessionId]',
      params: { sessionId },
    });
  });

  it('D1 · «Мої нотатки» lists my cooking notes newest first; «Дописати» adds one', async () => {
    useNotesStore.setState({
      byRecipe: {
        [OMELETTE]: [
          { text: 'яйця з холодильника', at: Date.UTC(2026, 11, 3, 12), source: 'cooking' },
          { text: 'менше солі', at: Date.UTC(2026, 11, 10, 12), source: 'finish' },
        ],
      },
    });
    await renderScreen();
    await screen.findByTestId('recipe-notes');

    const notes = screen.getAllByTestId(/^recipe-note-\d+$/);
    expect(notes[0]).toHaveTextContent('менше солі10 грудня · після готування');
    expect(notes[1]).toHaveTextContent('яйця з холодильника3 грудня · під час готування');

    await fireEvent.press(screen.getByTestId('recipe-notes-add'));
    await fireEvent.changeText(screen.getByTestId('note-input'), 'наступного разу з сиром');
    await fireEvent.press(screen.getByTestId('note-save'));

    expect(useNotesStore.getState().byRecipe[OMELETTE]?.at(-1)).toEqual(
      expect.objectContaining({ text: 'наступного разу з сиром', source: 'recipe' }),
    );
    expect(track).toHaveBeenCalledWith('cooking_note_added', {
      recipe_id: OMELETTE,
      source: 'recipe',
      length: 'наступного разу з сиром'.length,
    });
    expect(screen.getAllByTestId(/^recipe-note-\d+$/)).toHaveLength(3);
  });

  it('D1 · without notes there is no «Мої нотатки»', async () => {
    useNotesStore.setState({ byRecipe: {} });
    await renderScreen();
    await screen.findByTestId('recipe-title');

    expect(screen.queryByTestId('recipe-notes')).toBeNull();
  });

  it('D1 · a missing recipe shows the explanation and «Назад»', async () => {
    mockParams = { id: 'gone' };
    await renderScreen();

    expect(await screen.findByTestId('recipe-unavailable')).toBeTruthy();
    expect(track).toHaveBeenCalledWith('recipe_unavailable_shown', {
      recipe_id: 'gone',
      reason: 'not_found',
    });
    await fireEvent.press(screen.getByText(i18n.t('common.a11y.back')));
    expect(track).toHaveBeenCalledWith('nav_back_tapped', { screen: 'D1', method: 'button' });
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
