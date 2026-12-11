import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { recipe, step, timerStep } from '~/domain/recipe/__tests__/fixtures';
import { CookingFinishScreen } from '~/screens/CookingScreens/CookingFinish';
import { postCookedPhoto } from '~/shared/api/comments';
import { FEATURES } from '~/shared/config/features';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { capturePostcard, shareCookedResult } from '~/shared/services/share';
import { requestStoreReview } from '~/shared/services/storeReview';
import { useAuthStore } from '~/shared/store/auth';
import { useAuthGateStore } from '~/shared/store/authGate';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { historyEntryId, useHistoryStore } from '~/shared/store/history';
import { useNotesStore } from '~/shared/store/notes';
import { useStoreReviewStore } from '~/shared/store/storeReview';
import { useSubscriptionStore } from '~/shared/store/subscription';

const mockRouter = { replace: jest.fn(), dismissTo: jest.fn(), push: jest.fn() };
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/api/comments', () => ({
  ...jest.requireActual('~/shared/api/comments'),
  postCookedPhoto: jest.fn(),
}));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));
jest.mock('~/shared/services/share', () => ({
  capturePostcard: jest.fn(() => Promise.resolve('file:///cache/postcard.jpg')),
  shareCookedResult: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('~/shared/services/storeReview', () => ({
  requestStoreReview: jest.fn(() => Promise.resolve(true)),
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

const renderScreen = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CookingFinishScreen />
    </QueryClientProvider>,
  );

const SERVER_RECIPE_ID = '5b0e4f0a-3c1d-4e2f-9a8b-7c6d5e4f3a2b';

const omelette = recipe('omelette', [step('whisk'), timerStep('fry', 60)]);
const salad = recipe('salad', [step('cut')]);

const finishSession = (dishes = [omelette]) => {
  const store = useCookingSessionStore.getState();
  const sessionId = store.start({
    recipes: dishes.map(item => ({ recipe: item, servings: 2 })),
    doneStepIds: dishes.flatMap(item => item.steps.map(each => each.id)),
    checkedItems: 0,
    notificationsEnabled: false,
  });
  const closed = store.finish();
  useHistoryStore.getState().record({
    sessionId,
    cookedAt: closed?.endedAt ?? 0,
    elapsedSec: 0,
    dishes: dishes.map(item => ({ recipeId: item.id, title: item.title, servings: 2 })),
  });
  mockParams = { sessionId };
  return sessionId;
};

// A cooking finished some time before the one on the screen.
const recordEarlierCooking = () =>
  useHistoryStore.getState().record({
    sessionId: 'earlier',
    cookedAt: 1,
    elapsedSec: 0,
    dishes: [{ recipeId: 'salad', title: salad.title, servings: 2 }],
  });

describe('CookingFinishScreen', () => {
  // Set by the tests of what waits for the community.
  let community: { restore: () => void } | undefined;

  afterEach(() => {
    community?.restore();
    community = undefined;
  });

  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    // A subscriber, so the free plan's limits stay out of these tests.
    useSubscriptionStore.setState({ activeUntil: Date.now() + 24 * 60 * 60 * 1000 });
    jest.clearAllMocks();
    useCookingSessionStore.getState().clear();
    useHistoryStore.setState({ entries: [] });
    useNotesStore.setState({ byRecipe: {} });
    useAuthGateStore.setState({ request: null });
    useAuthStore.setState({ user: null });
    useStoreReviewStore.setState({ askedCount: 0 });
  });

  it('F7 · without a closed session shows the way home', async () => {
    mockParams = { sessionId: 'nope' };
    await renderScreen();

    expect(screen.getByTestId('finish-missing')).toBeTruthy();
  });

  it('F7 · a star saves the rating at once and a second tap changes it', async () => {
    const sessionId = finishSession();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-star-omelette-4'));
    await fireEvent.press(screen.getByTestId('finish-star-omelette-2'));

    const entry = useHistoryStore.getState().entries[0];
    expect(entry?.id).toBe(historyEntryId(sessionId, 'omelette'));
    expect(entry?.rating).toBe(2);
    expect(track).toHaveBeenCalledWith('recipe_rated', {
      recipe_id: 'omelette',
      rating: 4,
      source: 'finish',
    });
  });

  it('F7 · «Дописати нотатку» folds the postcard over the field; the note goes to the recipe', async () => {
    finishSession();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-note-omelette'));
    // The postcard folds into a row; the header and the buttons below step aside.
    expect(screen.getByTestId('finish-card-mini-omelette')).toBeTruthy();
    expect(screen.queryByTestId('finish-card-omelette')).toBeNull();
    expect(screen.queryByTestId('finish-header')).toBeNull();
    expect(screen.queryByTestId('finish-done')).toBeNull();
    expect(screen.getByTestId('note-save')).toBeDisabled();

    await fireEvent.changeText(screen.getByTestId('note-input'), '  менше солі ');
    expect(screen.getByTestId('finish-note-count')).toHaveTextContent('13 / 200');
    await fireEvent.press(screen.getByTestId('note-save'));

    expect(useNotesStore.getState().byRecipe.omelette?.[0]).toMatchObject({
      text: 'менше солі',
      source: 'finish',
    });
    // The postcard comes back with the note under it.
    expect(screen.getByTestId('finish-card-omelette')).toBeTruthy();
    expect(screen.getByTestId('finish-note-text-omelette')).toHaveTextContent('менше солі');
    expect(track).toHaveBeenCalledWith('cooking_note_added', {
      recipe_id: 'omelette',
      source: 'finish',
      length: 10,
    });
  });

  it('F7 · the notes written on F2 during this cooking stand under the postcard', async () => {
    const sessionId = finishSession();
    const startedAt = useCookingSessionStore.getState().session?.startedAt ?? 0;
    const { addNote } = useNotesStore.getState();
    addNote('omelette', 'старіша, з рецепта', startedAt - 1000, 'recipe');
    addNote('omelette', 'з минулого готування', startedAt - 1000, 'cooking');
    addNote('omelette', 'більше зелені', startedAt + 1000, 'cooking');
    expect(sessionId).toBeTruthy();
    await renderScreen();

    const notes = screen.getAllByTestId('finish-note-text-omelette');
    expect(notes).toHaveLength(1);
    expect(notes[0]).toHaveTextContent('більше зелені');
  });

  it('F7 · «Скасувати» unfolds the postcard and keeps nothing', async () => {
    finishSession();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-note-omelette'));
    await fireEvent.changeText(screen.getByTestId('note-input'), 'чернетка');
    await fireEvent.press(screen.getByTestId('note-cancel'));

    expect(screen.getByTestId('finish-card-omelette')).toBeTruthy();
    expect(screen.getByTestId('finish-done')).toBeTruthy();
    expect(useNotesStore.getState().byRecipe.omelette).toBeUndefined();
    expect(track).not.toHaveBeenCalledWith('cooking_note_added', expect.anything());
  });

  it('F7 · without a photo «Поділитись» sends the recipe as text', async () => {
    finishSession();
    await renderScreen();

    expect(screen.getByTestId('finish-hint-omelette')).toHaveTextContent(
      'Тапни зірки, щоб оцінити, і рамку — щоб додати фото',
    );
    await fireEvent.press(screen.getByTestId('finish-share-omelette'));

    expect(capturePostcard).not.toHaveBeenCalled();
    expect(shareCookedResult).toHaveBeenCalledWith({
      message: `Сьогодні на столі — «${omelette.title}», приготовано з CookMore. Класний рецепт!`,
      photoUri: undefined,
    });
  });

  it('F7 · with a photo «Поділитись листівкою» sends the postcard as a picture', async () => {
    const sessionId = finishSession();
    useHistoryStore.getState().attachPhoto(historyEntryId(sessionId, 'omelette'), {
      uri: 'file:///photos/omelette.jpg',
      caption: '',
      isPublic: false,
    });
    await renderScreen();

    expect(screen.getByTestId('finish-hint-omelette')).toHaveTextContent(
      'Друзі отримають цю листівку картинкою',
    );
    const share = screen.getByTestId('finish-share-omelette');
    expect(share).toHaveTextContent('Поділитись листівкою');
    await fireEvent.press(share);

    await waitFor(() =>
      expect(shareCookedResult).toHaveBeenCalledWith({
        message: `Сьогодні на столі — «${omelette.title}», приготовано з CookMore. Класний рецепт!`,
        photoUri: 'file:///cache/postcard.jpg',
      }),
    );
    expect(capturePostcard).toHaveBeenCalledTimes(1);
  });

  it('F7 · without the community the photo is saved to the history with «Зберегти»', async () => {
    const sessionId = finishSession();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-photo-omelette'));
    await fireEvent.press(screen.getByTestId('photo-camera'));
    await screen.findByTestId('photo-caption');
    expect(screen.queryByTestId('photo-public')).toBeNull();
    await fireEvent.press(screen.getByTestId('photo-save'));

    const entry = useHistoryStore
      .getState()
      .entries.find(item => item.id === historyEntryId(sessionId, 'omelette'));
    expect(entry?.photo).toMatchObject({ isPublic: false });
    expect(postCookedPhoto).not.toHaveBeenCalled();
  });

  it('F7 · a private photo is attached to the history entry', async () => {
    community = jest.replaceProperty(FEATURES, 'community', true);
    const sessionId = finishSession();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-photo-omelette'));
    await fireEvent.press(screen.getByTestId('photo-camera'));
    await fireEvent.changeText(await screen.findByTestId('photo-caption'), 'вийшло');
    await fireEvent.press(screen.getByTestId('photo-private'));

    const entry = useHistoryStore
      .getState()
      .entries.find(item => item.id === historyEntryId(sessionId, 'omelette'));
    expect(entry?.photo).toMatchObject({ caption: 'вийшло', isPublic: false });
    expect(track).toHaveBeenCalledWith('cooked_photo_posted', {
      recipe_id: 'omelette',
      source: 'finish',
      has_caption: true,
    });
    expect(screen.getByTestId('finish-photo-done-omelette')).toBeTruthy();
  });

  it('F7 · «Показати всім» from a guest opens A4 first', async () => {
    community = jest.replaceProperty(FEATURES, 'community', true);
    finishSession();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-photo-omelette'));
    await fireEvent.press(screen.getByTestId('photo-library'));
    await fireEvent.press(await screen.findByTestId('photo-public'));

    expect(useAuthGateStore.getState().request?.action).toBe('photo_post');
    expect(useHistoryStore.getState().entries[0]?.photo).toBeUndefined();
    expect(track).not.toHaveBeenCalledWith('cooked_photo_posted', expect.anything());
  });

  it('F7 · a public photo of a recipe on the server also goes to D4, without waiting', async () => {
    community = jest.replaceProperty(FEATURES, 'community', true);
    jest.mocked(postCookedPhoto).mockResolvedValue('photo-1');
    useAuthStore.setState({ user: { id: 'u1', isAnonymous: false } });
    finishSession([recipe(SERVER_RECIPE_ID, [step('boil')])]);
    await renderScreen();

    await fireEvent.press(screen.getByTestId(`finish-photo-${SERVER_RECIPE_ID}`));
    await fireEvent.press(screen.getByTestId('photo-camera'));
    await fireEvent.changeText(await screen.findByTestId('photo-caption'), 'смачно');
    await fireEvent.press(screen.getByTestId('photo-public'));

    expect(useHistoryStore.getState().entries[0]?.photo).toMatchObject({ isPublic: true });
    await waitFor(() =>
      expect(postCookedPhoto).toHaveBeenCalledWith({
        recipeId: SERVER_RECIPE_ID,
        photoUri: expect.any(String),
        caption: 'смачно',
      }),
    );
  });

  it('F7 · several dishes get a block each; «Готово» reports what was done', async () => {
    finishSession([omelette, salad]);
    await renderScreen();

    expect(screen.getByTestId('finish-dish-omelette')).toBeTruthy();
    expect(screen.getByTestId('finish-dish-salad')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('finish-share-salad'));
    expect(shareCookedResult).toHaveBeenCalledWith({
      message: `Сьогодні на столі — «${salad.title}», приготовано з CookMore. Класний рецепт!`,
      photoUri: undefined,
    });
    expect(track).toHaveBeenCalledWith('recipe_shared', { recipe_id: 'salad', source: 'finish' });

    await fireEvent.press(screen.getByTestId('finish-done'));
    expect(track).toHaveBeenCalledWith('cooking_finish_closed', {
      did_rate: false,
      did_photo: false,
      did_note: false,
      did_share: true,
    });
    expect(mockRouter.dismissTo).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: 'omelette' },
    });
  });

  it('J1 · the first «Готово» without a subscription opens J1 once', async () => {
    useSubscriptionStore.setState({ activeUntil: null, shownOnce: [] });
    finishSession([omelette]);
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-done'));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'first_cooking' },
    });
    expect(useSubscriptionStore.getState().shownOnce).toContain('first_cooking');
  });

  it('F7 · «Готово» of the second finished cooking asks the store for its rating dialog', async () => {
    recordEarlierCooking();
    finishSession([omelette]);
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-star-omelette-5'));
    await fireEvent.press(screen.getByTestId('finish-done'));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith('store_review_requested', { cookings_count: 2 }),
    );
    expect(requestStoreReview).toHaveBeenCalledTimes(1);
    expect(useStoreReviewStore.getState().askedCount).toBe(1);
  });

  it('F7 · the first finished cooking does not ask for a store rating', async () => {
    finishSession([omelette]);
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-done'));

    expect(requestStoreReview).not.toHaveBeenCalled();
  });

  it('F7 · a dish rated three stars puts the store rating off', async () => {
    recordEarlierCooking();
    finishSession([omelette]);
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-star-omelette-3'));
    await fireEvent.press(screen.getByTestId('finish-done'));

    expect(requestStoreReview).not.toHaveBeenCalled();
    expect(useStoreReviewStore.getState().askedCount).toBe(0);
  });

  it('F7 · the store rating is not asked for on the tap that opens J1', async () => {
    useSubscriptionStore.setState({ activeUntil: null, shownOnce: [] });
    recordEarlierCooking();
    finishSession([omelette]);
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-done'));

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'first_cooking' },
    });
    expect(requestStoreReview).not.toHaveBeenCalled();
  });

  it('F7 · a store without a rating dialog does not use up a request', async () => {
    jest.mocked(requestStoreReview).mockResolvedValueOnce(false);
    recordEarlierCooking();
    finishSession([omelette]);
    await renderScreen();

    await fireEvent.press(screen.getByTestId('finish-done'));

    await waitFor(() => expect(requestStoreReview).toHaveBeenCalledTimes(1));
    expect(useStoreReviewStore.getState().askedCount).toBe(0);
    expect(track).not.toHaveBeenCalledWith('store_review_requested', expect.anything());
  });
});
