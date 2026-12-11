import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { HomeScreen } from '~/screens/TodayTab/Home';
import { getRecipe } from '~/shared/api/recipes';
import { FEATURES } from '~/shared/config/features';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { getNotificationsPermission } from '~/shared/services/notifications';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { useHistoryStore } from '~/shared/store/history';
import { useNetworkStore } from '~/shared/store/network';
import { useNotificationsPrimerStore } from '~/shared/store/notificationsPrimer';
import { usePreferencesStore } from '~/shared/store/preferences';
import { useRecentRecipesStore } from '~/shared/store/recentRecipes';
import { useRecipeCreateStore } from '~/shared/store/recipeCreate';

const OMELETTE = 'ref-spinach-omelette';
// A card of «Що приготувати сьогодні», not its bookmark or cover.
const SUGGESTION_CARD = /^home-suggestion-(?!bookmark-).*(?<!-cover)$/;

const mockRouter = { push: jest.fn(), navigate: jest.fn() };
// The latest focus effects, so a test can bring B1 back into focus.
const mockFocusEffects = new Set<() => void>();
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: () => () => undefined, isFocused: () => true }),
  useFocusEffect: (effect: () => void) => {
    mockFocusEffects.add(effect);
    jest.requireActual('react').useEffect(effect, [effect]);
  },
}));
const refocus = () => act(() => mockFocusEffects.forEach(effect => effect()));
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
    mockFocusEffects.clear();
    useRecentRecipesStore.setState({ ids: [] });
    useCookingSessionStore.getState().clear();
    useHistoryStore.setState({ entries: [] });
  });

  it('B1 · «Почати готування» → «Обрати рецепт» opens the recipe on D1 and is open again on the way back', async () => {
    await renderScreen();

    expect(screen.getByTestId('home-cooking-mode')).toBeTruthy();
    expect(screen.getByText('Крок за кроком, усі таймери поруч')).toBeTruthy();
    expect(screen.queryByTestId('home-continue')).toBeNull();

    await fireEvent.press(screen.getByTestId('home-cooking-start'));
    expect(track).toHaveBeenCalledWith('home_cooking_start_tapped');

    await fireEvent.press(await screen.findByTestId(`add-recipe-starters-${OMELETTE}`));
    expect(track).toHaveBeenCalledWith('home_picker_recipe_tapped', {
      recipe_id: OMELETTE,
      section: 'starters',
      position: expect.any(Number),
    });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: OMELETTE },
    });
  });

  it('B1 · back from D1 the «Обрати рецепт» sheet is open again; not once cooking started', async () => {
    const calls: string[] = [];
    const present = jest
      .spyOn(BottomSheetModal.prototype, 'present')
      .mockImplementation(function (this: { props: { name: string } }) {
        calls.push(`present:${this.props.name}`);
      });
    const dismiss = jest
      .spyOn(BottomSheetModal.prototype, 'dismiss')
      .mockImplementation(function (this: { props: { name: string } }) {
        calls.push(`dismiss:${this.props.name}`);
      });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-cooking-start'));
    await fireEvent.press(await screen.findByTestId(`add-recipe-starters-${OMELETTE}`));
    expect(calls).toEqual(['present:sheet_add_recipe', 'dismiss:sheet_add_recipe']);

    await refocus();
    expect(calls.slice(2)).toEqual(['present:sheet_add_recipe']);

    // Cooking started from D1: back on B1 the sheet stays closed.
    await fireEvent.press(await screen.findByTestId(`add-recipe-starters-${OMELETTE}`));
    const recipe = await getRecipe(OMELETTE, 'uk');
    if (!recipe) throw new Error('No omelette');
    await act(() => {
      useCookingSessionStore.getState().start({
        recipes: [{ recipe, servings: 2 }],
        doneStepIds: [],
        checkedItems: 0,
        notificationsEnabled: false,
      });
    });
    await refocus();
    expect(calls.slice(3)).toEqual(['dismiss:sheet_add_recipe']);
    present.mockRestore();
    dismiss.mockRestore();
  });

  it('B1 · кнопка фільтрів: the picker steps aside for C2 and comes back with the filters', async () => {
    const calls: string[] = [];
    const record = (verb: string) =>
      function (this: { props: { name: string } }) {
        calls.push(`${verb}:${this.props.name}`);
      };
    const present = jest
      .spyOn(BottomSheetModal.prototype, 'present')
      .mockImplementation(record('present'));
    const dismiss = jest
      .spyOn(BottomSheetModal.prototype, 'dismiss')
      .mockImplementation(record('dismiss'));
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-cooking-start'));
    await fireEvent.press(await screen.findByTestId('add-recipe-filters'));
    expect(calls).toEqual([
      'present:sheet_add_recipe',
      'dismiss:sheet_add_recipe',
      'present:sheet_filters',
    ]);

    await fireEvent.press(screen.getByTestId('filters-time-15'));
    await fireEvent.press(screen.getByTestId('filters-apply'));

    expect(calls.slice(3)).toEqual(['present:sheet_add_recipe', 'dismiss:sheet_filters']);
    expect(screen.getByTestId('add-recipe-chip-time:15')).toBeTruthy();
    present.mockRestore();
    dismiss.mockRestore();
  });

  it('B1 · the round search button goes to the search tab', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-cooking-search'));

    expect(track).toHaveBeenCalledWith('home_cooking_search_tapped');
    expect(mockRouter.navigate).toHaveBeenCalledWith({
      pathname: '/search',
      params: { focus: '1' },
    });
  });

  it('B1 · the «Не знаю, що хочу» banner opens C3', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-discover'));
    expect(track).toHaveBeenCalledWith('discover_wizard_opened', { source: 'home_banner' });
    expect(mockRouter.push).toHaveBeenCalledWith('/discover');
  });

  it('B1 · «Швидкий таймер» opens F10; «Запустити» starts a timers-only session', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-actions-quick-timer'));
    expect(track).toHaveBeenCalledWith('quick_timer_opened', { source: 'home' });

    await fireEvent.press(screen.getByTestId('quick-timer-process-boil'));
    expect(track).toHaveBeenCalledWith('quick_timer_process_selected', { process: 'boil' });
    await fireEvent.press(screen.getByTestId('quick-timer-preset-300'));
    expect(track).toHaveBeenCalledWith('quick_timer_preset_tapped', { duration_sec: 300 });
    await fireEvent.press(screen.getByTestId('quick-timer-start'));

    expect(track).toHaveBeenCalledWith('quick_timer_started', {
      process: 'boil',
      duration_sec: 300,
      during_cooking: false,
    });
    expect(useCookingSessionStore.getState().session).toMatchObject({
      recipes: [],
      status: 'active',
    });
    expect(await screen.findByTestId('home-active-cooking')).toBeTruthy();
    expect(screen.getAllByText('Швидкий таймер').length).toBeGreaterThan(0);
  });

  it('B1 · one quick timer: «Готово раніше» ends it, the card opens its F3', async () => {
    useCookingSessionStore
      .getState()
      .startQuickTimer({ process: 'boil', label: 'варю', durationSec: 300 });
    await renderScreen();

    expect(screen.queryByTestId('home-active-return')).toBeNull();
    await fireEvent.press(screen.getByTestId('home-active-open'));
    expect(await screen.findByTestId('timer-detail')).toBeTruthy();
    expect(screen.queryByText('Скасувати таймер')).toBeNull();

    await fireEvent.press(screen.getByTestId('home-active-finish-early'));
    expect(track).toHaveBeenCalledWith(
      'timer_finished_early',
      expect.objectContaining({ remaining_sec: expect.any(Number) }),
    );
    expect(useCookingSessionStore.getState().session?.status).not.toBe('active');
  });

  it('F10 · «Запустити» asks A5 first when notifications were never asked; the timer waits for it', async () => {
    jest
      .mocked(getNotificationsPermission)
      .mockResolvedValueOnce({ status: 'undetermined', canAskAgain: true });
    usePreferencesStore.setState({ notificationsPrimerShownAt: null });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-actions-quick-timer'));
    await fireEvent.press(screen.getByTestId('quick-timer-preset-300'));
    await fireEvent.press(screen.getByTestId('quick-timer-start'));

    await waitFor(() => expect(useNotificationsPrimerStore.getState().request).not.toBeNull());
    expect(useCookingSessionStore.getState().session).toBeNull();

    await act(async () => useNotificationsPrimerStore.getState().request?.run());
    expect(useCookingSessionStore.getState().session).toMatchObject({ recipes: [] });
    useNotificationsPrimerStore.setState({ request: null });
  });

  it('B1 · «Додати рецепт» opens E1', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('home-actions-add-recipe'));
    expect(useRecipeCreateStore.getState().source).toBe('home');
    useRecipeCreateStore.getState().close();
  });

  it('B1 · a newcomer also gets the recipes for the time of day; a card opens D1', async () => {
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

  it('B1 · the blocks go in the order of the approved board; «Продовжити» is last', async () => {
    useRecentRecipesStore.setState({ ids: [OMELETTE] });
    await renderScreen();
    await screen.findByTestId('home-suggestions-cards');

    const order = [
      'home-cooking-mode',
      'home-discover',
      'home-quick-actions',
      'home-suggestions',
      `home-continue-${OMELETTE}`,
    ].map(id => JSON.stringify(screen.toJSON()).indexOf(`"testID":"${id}"`));
    expect(order.every(at => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('B1 · «Продовжити»: a recipe without a cover shows my latest photo of it from F7', async () => {
    const cooked = (at: number, uri: string) => ({
      id: `s${at}:${OMELETTE}`,
      sessionId: `s${at}`,
      recipeId: OMELETTE,
      title: 'Омлет',
      servings: 2,
      cookedAt: at,
      elapsedSec: 0,
      photo: { uri, caption: '', isPublic: false },
    });
    useHistoryStore.setState({
      entries: [cooked(2, 'file:///documents/new.jpg'), cooked(1, 'file:///documents/old.jpg')],
    });
    useRecentRecipesStore.setState({ ids: [OMELETTE] });
    await renderScreen();

    const cover = await screen.findByTestId(`home-continue-${OMELETTE}-cover`);
    expect(JSON.stringify(cover.props.source)).toContain('file:///documents/new.jpg');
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
    expect(screen.getByTestId('home-cooking-mode')).toBeTruthy();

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

  it('B1 · without the community there is no bell', async () => {
    await renderScreen();

    expect(screen.queryByTestId('home-notifications')).toBeNull();
  });

  it('B1 · the bell opens I4', async () => {
    const community = jest.replaceProperty(FEATURES, 'community', true);
    try {
      await renderScreen();

      await fireEvent.press(screen.getByTestId('home-notifications'));

      expect(track).toHaveBeenCalledWith('notifications_opened', {
        source: 'home',
        unread_count: 0,
      });
      expect(mockRouter.push).toHaveBeenCalledWith('/notifications');
    } finally {
      community.restore();
    }
  });

  it('opens the kit gallery in a development build', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Галерея набору' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/dev/kit');
  });
});
