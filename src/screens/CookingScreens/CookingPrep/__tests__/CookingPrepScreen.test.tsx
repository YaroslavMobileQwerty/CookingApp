import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { CookingPrepScreen } from '~/screens/CookingScreens/CookingPrep';
import { getRecipe } from '~/shared/api/recipes';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { useNetworkStore } from '~/shared/store/network';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useServingsStore } from '~/shared/store/servings';

const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) };
let mockParams: Record<string, string> = { recipeId: 'ref-spinach-omelette' };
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
jest.mock('~/shared/hooks/useNotificationsPrimer', () => ({
  useNotificationsPrimer: () => (run: () => void) => run(),
}));
jest.mock('~/shared/services/notifications', () => ({
  getNotificationsPermission: jest.fn(() =>
    Promise.resolve({ status: 'granted', canAskAgain: true }),
  ),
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
      client={new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })}
    >
      <CookingPrepScreen />
    </QueryClientProvider>,
  );
  await screen.findByTestId('prep-total');
};

describe('CookingPrepScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { recipeId: 'ref-spinach-omelette' };
    useServingsStore.setState({ byRecipe: {} });
    // F1 «Додати ще страву» offers the book: the omelette and the salad are saved.
    useSavedRecipesStore.setState({ byId: { 'ref-spinach-omelette': 1, 'ref-cucumber-salad': 2 } });
    useCookingSessionStore.getState().clear();
    useNetworkStore.setState({ isOnline: true });
  });

  it('F1 · opens with the recipe as the first dish and reports it', async () => {
    await renderScreen();

    expect(screen.getByTestId('prep-dish-ref-spinach-omelette')).toBeTruthy();
    expect(screen.queryByTestId('prep-remove-ref-spinach-omelette')).toBeNull();
    // One dish: nothing to compare «по черзі» with.
    expect(screen.queryByTestId('prep-together')).toBeNull();
    // The servings read as one line; another dish is added with the round «+».
    expect(screen.getByText('2 порції')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Додати ще страву' })).toBeTruthy();
    expect(track).toHaveBeenCalledWith('cooking_prep_opened', {
      recipe_id: 'ref-spinach-omelette',
      source: 'recipe',
      servings: 2,
    });
  });

  it('F1 · servings change within 1–24 and are kept for next time', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByLabelText(i18n.t('common.a11y.increase')));
    expect(useServingsStore.getState().byRecipe['ref-spinach-omelette']).toBe(3);
    expect(track).toHaveBeenCalledWith('recipe_servings_changed', {
      recipe_id: 'ref-spinach-omelette',
      from: 2,
      to: 3,
    });
  });

  it('F1 · «Відмітити все» ticks every row of the checklist', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('prep-check-all'));
    expect(track).toHaveBeenCalledWith('prep_all_checked', { count: expect.any(Number) });
  });

  it('F1 · a second dish comes from the book with the next ink; «×» removes it', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('prep-add-dish'));
    expect(track).toHaveBeenCalledWith('prep_recipe_picker_opened', { recipes_count: 1 });
    await waitFor(() => expect(screen.getByTestId('add-recipe-ref-cucumber-salad')).toBeTruthy());
    await fireEvent.press(screen.getByTestId('add-recipe-ref-cucumber-salad'));

    expect(track).toHaveBeenCalledWith('prep_recipe_added', {
      recipe_id: 'ref-cucumber-salad',
      recipes_count: 2,
    });
    expect(screen.getByTestId('prep-checklist-ref-cucumber-salad')).toBeTruthy();
    expect(screen.getByTestId('prep-together')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('prep-remove-ref-cucumber-salad'));
    expect(track).toHaveBeenCalledWith('prep_recipe_removed', {
      recipe_id: 'ref-cucumber-salad',
      recipes_count: 1,
    });
    expect(screen.queryByTestId('prep-checklist-ref-cucumber-salad')).toBeNull();
  });

  it('F1 · the picker also searches all recipes; one found there joins once it is loaded', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('prep-add-dish'));
    await fireEvent.changeText(await screen.findByTestId('add-recipe-search'), 'борщ');

    // Not in the book, so it stands under «Усі рецепти».
    const found = await screen.findByTestId(
      'add-recipe-everywhere-ref-borscht',
      {},
      { timeout: 3000 },
    );
    expect(screen.getByText('Такого рецепта в книзі немає')).toBeTruthy();
    await fireEvent.press(found);

    await waitFor(() => expect(screen.getByTestId('prep-checklist-ref-borscht')).toBeTruthy());
    expect(track).toHaveBeenCalledWith('prep_recipe_added', {
      recipe_id: 'ref-borscht',
      recipes_count: 2,
    });
  });

  it('F1 · offline the picker says it searches the book only', async () => {
    useNetworkStore.setState({ isOnline: false });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('prep-add-dish'));
    await fireEvent.changeText(await screen.findByTestId('add-recipe-search'), 'борщ');

    expect(await screen.findByText('Без мережі шукаю лише в книзі')).toBeTruthy();
    expect(screen.queryByTestId('add-recipe-everywhere-ref-borscht')).toBeNull();
  });

  it('F1 · «Поїхали» starts the session with ticked prep steps and opens F2', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('prep-step-om-s1'));
    await fireEvent.press(screen.getByTestId('prep-go'));

    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalled());
    const session = useCookingSessionStore.getState().session;
    expect(session?.steps['om-s1']?.status).toBe('done');
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/cook/[sessionId]',
      params: { sessionId: session?.id },
    });
    expect(track).toHaveBeenCalledWith(
      'cooking_started',
      expect.objectContaining({ prep_steps_done: 1, notifications_enabled: true }),
    );
  });

  const startPasta = async () => {
    const pasta = await getRecipe('ref-pasta-navy', 'uk');
    if (!pasta) throw new Error('No reference pasta');
    return useCookingSessionStore.getState().start({
      recipes: [{ recipe: pasta, servings: pasta.servings }],
      doneStepIds: [],
      checkedItems: 0,
      notificationsEnabled: false,
    });
  };

  it('F1 · «Поїхали» while another recipe cooks asks first; «Повернутись» opens that cooking', async () => {
    const pastaSession = await startPasta();
    jest.clearAllMocks();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('prep-go'));

    expect(track).toHaveBeenCalledWith('cooking_conflict_shown', {
      recipe_id: 'ref-spinach-omelette',
      active_recipe_id: 'ref-pasta-navy',
    });
    await fireEvent.press(screen.getByTestId('conflict-return'));

    expect(track).toHaveBeenCalledWith('cooking_conflict_resolved', { choice: 'return' });
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/cook/[sessionId]',
      params: { sessionId: pastaSession },
    });
    expect(useCookingSessionStore.getState().session?.id).toBe(pastaSession);
  });

  it('F1 · «Завершити й почати це» ends the other cooking and starts this one', async () => {
    const pastaSession = await startPasta();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('prep-go'));
    await fireEvent.press(screen.getByTestId('conflict-replace'));
    await fireEvent.press(screen.getByTestId('conflict-confirm-replace'));

    await waitFor(() =>
      expect(useCookingSessionStore.getState().session?.recipes[0]?.recipeId).toBe(
        'ref-spinach-omelette',
      ),
    );
    expect(useCookingSessionStore.getState().session?.id).not.toBe(pastaSession);
    expect(track).toHaveBeenCalledWith('cooking_conflict_resolved', { choice: 'replace' });
  });

  it('F1 · «×» goes back and keeps nothing but servings', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('prep-close'));
    expect(track).toHaveBeenCalledWith('cooking_prep_closed', {
      recipe_id: 'ref-spinach-omelette',
    });
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
