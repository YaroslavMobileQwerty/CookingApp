import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { HomeScreen } from '~/screens/TodayTab/Home';
import { getRecipe } from '~/shared/api/recipes';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { getNotificationsPermission } from '~/shared/services/notifications';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { useNetworkStore } from '~/shared/store/network';
import { useNotificationsPrimerStore } from '~/shared/store/notificationsPrimer';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useRecentRecipesStore } from '~/shared/store/recentRecipes';
import { useRecipeCreateStore } from '~/shared/store/recipeCreate';

const OMELETTE = 'ref-spinach-omelette';
// A card of «Що приготувати сьогодні», not its bookmark or cover.
const SUGGESTION_CARD = /^home-suggestion-(?!bookmark-).*(?<!-cover)$/;

const mockRouter = { push: jest.fn(), navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));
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
  getNotificationsPermission: jest.fn(async () => ({ status: 'granted', canAskAgain: true })),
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
      <HomeScreen />
    </QueryClientProvider>,
    // The quick timer sheet's wheels need the gesture root the app has in BottomSheetProvider.
    { wrapper: GestureHandlerRootView },
  );
};

describe('HomeScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useRecentRecipesStore.setState({ ids: [] });
    useCookingSessionStore.getState().clear();
  });

  it('B1 · a newcomer sees «Режим готування»; «Почати готування» picks a recipe for F1', async () => {
    await renderScreen();

    expect(screen.getByTestId('home-cooking-mode')).toBeTruthy();
    expect(screen.queryByTestId('home-continue')).toBeNull();

    await fireEvent.press(screen.getByTestId('home-cooking-start'));
    expect(track).toHaveBeenCalledWith('home_cooking_start_tapped');

    await fireEvent.press(await screen.findByTestId(`add-recipe-${OMELETTE}`));
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/cook/prep/[recipeId]',
      params: { recipeId: OMELETTE },
    });
  });

  it('B1 · «Знайди рецепт» goes to the search tab', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-cooking-search'));

    expect(track).toHaveBeenCalledWith('home_cooking_search_tapped');
    expect(mockRouter.navigate).toHaveBeenCalledWith({
      pathname: '/search',
      params: { focus: '1' },
    });
  });

  it('B1 · «Що можна зробити»: E1, C3 and the shopping tab', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-quick-add-recipe'));
    expect(useRecipeCreateStore.getState().source).toBe('home');
    useRecipeCreateStore.getState().close();

    await fireEvent.press(screen.getByTestId('home-quick-discover'));
    expect(track).toHaveBeenCalledWith('discover_wizard_opened', { source: 'home_actions' });
    expect(mockRouter.push).toHaveBeenCalledWith('/discover');

    await fireEvent.press(screen.getByTestId('home-quick-shopping'));
    expect(track).toHaveBeenCalledWith('tab_selected', { tab: 'shopping', from_tab: 'today' });
    expect(mockRouter.navigate).toHaveBeenCalledWith('/shopping');
  });

  it('B1 · «Що можна зробити» → «Швидкий таймер» opens F10; «Запустити» starts a timers-only session', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-quick-timer'));
    expect(track).toHaveBeenCalledWith('quick_timer_opened', { source: 'home' });

    await fireEvent.press(screen.getByTestId('quick-timer-process-boil'));
    expect(track).toHaveBeenCalledWith('quick_timer_process_selected', { process: 'boil' });
    await fireEvent.press(screen.getByTestId('quick-timer-preset-180'));
    expect(track).toHaveBeenCalledWith('quick_timer_preset_tapped', { duration_sec: 180 });
    await fireEvent.press(screen.getByTestId('quick-timer-start'));

    expect(track).toHaveBeenCalledWith('quick_timer_started', {
      process: 'boil',
      duration_sec: 180,
      has_custom_name: false,
      during_cooking: false,
    });
    expect(useCookingSessionStore.getState().session).toMatchObject({
      recipes: [],
      status: 'active',
    });
    expect(await screen.findByTestId('home-active-cooking')).toBeTruthy();
    expect(screen.getAllByText('Швидкий таймер').length).toBeGreaterThan(0);
  });

  it('F10 · «Запустити» asks A5 first when notifications were never asked; the timer waits for it', async () => {
    jest
      .mocked(getNotificationsPermission)
      .mockResolvedValueOnce({ status: 'undetermined', canAskAgain: true });
    usePreferencesStore.setState({ notificationsPrimerShownAt: null });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-quick-timer'));
    await fireEvent.press(screen.getByTestId('quick-timer-preset-180'));
    await fireEvent.press(screen.getByTestId('quick-timer-start'));

    await waitFor(() => expect(useNotificationsPrimerStore.getState().request).not.toBeNull());
    expect(useCookingSessionStore.getState().session).toBeNull();

    await act(async () => useNotificationsPrimerStore.getState().request?.run());
    expect(useCookingSessionStore.getState().session).toMatchObject({ recipes: [] });
    useNotificationsPrimerStore.setState({ request: null });
  });

  it('B1 · «Швидкі дії» show without «Що можна зробити»: E1 and F10', async () => {
    useRecentRecipesStore.setState({ ids: [OMELETTE] });
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('home-actions-add-recipe'));
    expect(screen.queryByTestId('home-quick-start')).toBeNull();
    expect(useRecipeCreateStore.getState().source).toBe('home');
    useRecipeCreateStore.getState().close();

    await fireEvent.press(screen.getByTestId('home-actions-quick-timer'));
    expect(track).toHaveBeenCalledWith('quick_timer_opened', { source: 'home' });
  });

  it('B1 · «Що приготувати сьогодні» → «Не знаю, що хочу» opens C3', async () => {
    useRecentRecipesStore.setState({ ids: [OMELETTE] });
    await renderScreen();

    await fireEvent.press(await screen.findByTestId('home-suggestions-discover'));
    expect(track).toHaveBeenCalledWith('discover_wizard_opened', { source: 'home_suggestions' });
    expect(mockRouter.push).toHaveBeenCalledWith('/discover');
  });

  it('B1 · «Що приготувати сьогодні» shows three cards; a card opens D1', async () => {
    useRecentRecipesStore.setState({ ids: [OMELETTE] });
    await renderScreen();

    await screen.findByTestId('home-suggestions-cards');
    const cards = screen.getAllByTestId(SUGGESTION_CARD);
    expect(cards).toHaveLength(3);

    await fireEvent.press(cards[1]!);
    const [, props] = jest
      .mocked(track)
      .mock.calls.find(([name]) => name === 'home_suggestion_tapped') as [
      string,
      { recipe_id: string; position: number },
    ];
    expect(props.position).toBe(1);
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: props.recipe_id },
    });
  });

  it('B1 · offline «Що приготувати сьогодні» picks from the recipes on the device', async () => {
    useNetworkStore.setState({ isOnline: false });
    useRecentRecipesStore.setState({ ids: [OMELETTE] });
    try {
      await renderScreen();

      await screen.findByTestId('home-suggestions-cards');
      expect(screen.getAllByTestId(SUGGESTION_CARD)).toHaveLength(3);
    } finally {
      useNetworkStore.setState({ isOnline: true });
    }
  });

  it('B1 · a newcomer finds «Не знаю, що хочу» only in «Що можна зробити»', async () => {
    await renderScreen();

    expect(screen.getByTestId('home-quick-discover')).toBeTruthy();
    expect(screen.queryByTestId('home-suggestions')).toBeNull();
  });

  it('B1 · «Продовжити» opens a recent recipe; «×» takes it off the strip', async () => {
    useRecentRecipesStore.setState({ ids: [OMELETTE] });
    await renderScreen();

    await fireEvent.press(await screen.findByTestId(`home-continue-${OMELETTE}`));
    expect(track).toHaveBeenCalledWith('home_continue_tapped', {
      recipe_id: OMELETTE,
      position: 0,
      kind: 'recipe',
    });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: OMELETTE },
    });
    expect(screen.queryByTestId('home-cooking-mode')).toBeNull();

    await fireEvent.press(screen.getByTestId(`home-continue-remove-${OMELETTE}`));
    expect(track).toHaveBeenCalledWith('home_continue_removed', {
      recipe_id: OMELETTE,
      kind: 'recipe',
    });
    expect(useRecentRecipesStore.getState().ids).toEqual([]);
  });

  it('B1 · the active cooking card returns to F2', async () => {
    const recipe = await getRecipe(OMELETTE, 'uk');
    if (!recipe) throw new Error('No omelette');
    const sessionId = useCookingSessionStore.getState().start({
      recipes: [{ recipe, servings: 2 }],
      doneStepIds: [],
      checkedItems: 0,
      notificationsEnabled: false,
    });
    await renderScreen();

    expect(screen.getByText('Крок 1 з 6 · Миємо шпинат')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('home-active-return'));

    expect(track).toHaveBeenCalledWith('home_active_cooking_tapped', { recipe_id: OMELETTE });
    expect(mockRouter.navigate).toHaveBeenCalledWith({
      pathname: '/cook/[sessionId]',
      params: { sessionId },
    });
  });

  it('B1 · the bell opens I4', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-notifications'));

    expect(track).toHaveBeenCalledWith('notifications_opened', { source: 'home', unread_count: 0 });
    expect(mockRouter.push).toHaveBeenCalledWith('/notifications');
  });

  it('opens the kit gallery in a development build', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Галерея набору' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/dev/kit');
  });
});
