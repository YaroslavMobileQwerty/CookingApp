import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { draftToRecipe, emptyDraft, type RecipeDraft } from '~/domain/recipe/draft';
import type { Step } from '~/domain/recipe/types';
import { EditorStepsScreen } from '~/screens/EditorScreens/EditorSteps';
import { AiError, parallelizeRecipe } from '~/shared/api/ai';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { useDraftsStore } from '~/shared/store/drafts';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useToastStore } from '~/shared/store/toast';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useSubscriptionStore } from '~/shared/store/subscription';

const mockRouter = { push: jest.fn(), back: jest.fn(), dismiss: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ id: 'd1' }),
}));
jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'));
jest.mock('~/shared/services/analytics', () => ({
  track: jest.fn(),
  trackSheetOpened: jest.fn(),
  trackSheetClosed: jest.fn(),
}));
jest.mock('~/shared/api/ai', () => ({
  ...jest.requireActual('~/shared/api/ai'),
  parallelizeRecipe: jest.fn(),
}));

const step = (values: Partial<Step> & Pick<Step, 'id' | 'title'>): Step => ({
  trackId: 'track-pot',
  text: '',
  process: 'boil',
  attention: 'passive',
  dependsOn: [],
  ingredientIds: [],
  ...values,
});

const DRAFT: RecipeDraft = {
  ...emptyDraft({ id: 'd1', method: 'manual', now: 1, visibility: 'public', locale: 'uk' }),
  title: 'Паста з соусом',
  step: 'steps',
  tracks: [{ id: 'track-pot', kind: 'pot', label: 'Каструля' }],
  steps: [
    step({ id: 's1', title: 'Зварити пасту', durationSec: 600 }),
    step({ id: 's2', title: 'Зробити соус', durationSec: 300, dependsOn: ['s1'] }),
  ],
};

// The planner moves the sauce to the pan and lets it run with the pasta.
const PROPOSAL = {
  ...draftToRecipe(DRAFT, 'u1'),
  tracks: [
    { id: 'track-pot', kind: 'pot' as const, label: 'Каструля' },
    { id: 'track-pan', kind: 'pan' as const, label: 'Сковорідка' },
  ],
  steps: [
    step({ id: 's1', title: 'Зварити пасту', durationSec: 600 }),
    step({
      id: 's2',
      title: 'Зробити соус',
      durationSec: 300,
      trackId: 'track-pan',
      process: 'fry',
    }),
  ],
};

const draft = () => useDraftsStore.getState().byId.d1;

const renderScreen = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
        })
      }
    >
      <GestureHandlerRootView>
        <EditorStepsScreen />
      </GestureHandlerRootView>
    </QueryClientProvider>,
  );

describe('EditorStepsScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  // The draft is written to the device a second after a change; tests write it at once.
  afterEach(flushDelayedWrites);

  beforeEach(() => {
    // A subscriber, so the free plan's limits stay out of these tests.
    useSubscriptionStore.setState({ activeUntil: Date.now() + 24 * 60 * 60 * 1000 });
    jest.clearAllMocks();
    useDraftsStore.setState({ byId: { d1: DRAFT } });
    useOwnRecipesStore.setState({ byId: {} });
    useToastStore.setState({ message: null, action: null });
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });
  });

  it('E4 · «+ Крок» adds a step that waits for the last step holding the cook', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('step-add'));

    // The sauce's timer is the last step and nobody waits for it; the pasta's timer is waited for.
    const steps = draft()?.steps ?? [];
    expect(steps).toHaveLength(3);
    expect(steps[2]?.dependsOn).toEqual(['s1']);
    expect(track).toHaveBeenCalledWith('editor_step_added');
  });

  it('E4 · «Наступний крок чекає на таймер» shows on a timer with a step after it', async () => {
    await renderScreen();

    expect(screen.queryByTestId('step-waits-s2')).toBeNull();
    expect(screen.queryByTestId('step-attention-s1')).toBeNull();
    expect(screen.queryByTestId('step-after-s1')).toBeNull();
    const toggle = screen.getByTestId('step-waits-s1');
    expect(toggle.props.accessibilityState).toMatchObject({ checked: true });

    await fireEvent.press(toggle);

    expect(draft()?.steps[1]?.dependsOn).toEqual([]);
    expect(screen.getByTestId('step-waits-s1').props.accessibilityState).toMatchObject({
      checked: false,
    });
  });

  it('E4 · «Тривалість» sets the step timer', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('step-duration-s1'));
    await fireEvent.changeText(screen.getByTestId('duration-minutes'), '5');
    await fireEvent.changeText(screen.getByTestId('duration-seconds'), '');
    await fireEvent.press(screen.getByTestId('duration-set'));

    expect(draft()?.steps[0]?.durationSec).toBe(300);
    expect(track).toHaveBeenCalledWith('editor_step_duration_set', { duration_sec: 300 });
  });

  it('E4 · one step is open: the first, until another folded row is tapped', async () => {
    await renderScreen();

    expect(screen.getByTestId('step-title-s1')).toBeTruthy();
    expect(screen.queryByTestId('step-title-s2')).toBeNull();

    await fireEvent.press(screen.getByTestId('step-open-s2'));

    expect(screen.getByTestId('step-title-s2')).toBeTruthy();
    expect(screen.queryByTestId('step-title-s1')).toBeNull();
    expect(screen.getByTestId('step-open-s1')).toBeTruthy();
  });

  it('E4 · «Де» moves the step to another cookware', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('step-open-s2'));
    await fireEvent.press(screen.getByTestId('step-place-s2'));
    expect(screen.getByText('На чому готувати')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('place-pan'));

    const moved = draft()?.steps[1];
    const pan = draft()?.tracks.find(entry => entry.kind === 'pan');
    expect(moved?.trackId).toBe(pan?.id);
    expect(track).toHaveBeenCalledWith('editor_step_place_set', { place: 'pan' });
  });

  it('E4 · «Опублікувати» shows what is missing and publishes nothing', async () => {
    useDraftsStore.setState({
      byId: { d1: { ...DRAFT, steps: [step({ id: 's1', title: '' })] } },
    });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('steps-publish'));

    expect(screen.getByText('Назви крок коротко')).toBeTruthy();
    expect(useOwnRecipesStore.getState().byId).toEqual({});
    expect(track).not.toHaveBeenCalledWith('recipe_published', expect.anything());
  });

  it('E4 · «Опублікувати» puts the recipe in the book and opens it', async () => {
    await renderScreen();

    await act(async () => {
      fireEvent.press(screen.getByTestId('steps-publish'));
    });

    expect(useOwnRecipesStore.getState().byId.d1).toMatchObject({ title: 'Паста з соусом' });
    expect(draft()).toBeUndefined();
    expect(track).toHaveBeenCalledWith('recipe_published', {
      recipe_id: 'd1',
      visibility: 'public',
      method: 'manual',
      steps_count: 2,
      timers_count: 2,
      tracks_count: 1,
      ingredients_count: 0,
    });
    expect(mockRouter.dismiss).toHaveBeenCalledWith(3);
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: 'd1' },
    });
  });

  it('E4 · «Розкласти паралельно» shows the gain, «Скасувати розкладку» brings the list back', async () => {
    jest.mocked(parallelizeRecipe).mockResolvedValueOnce({
      result: { recipe: PROPOSAL, uncertain: [] },
      remaining: 4,
    });
    await renderScreen();

    await act(async () => {
      fireEvent.press(screen.getByTestId('steps-parallelize'));
    });

    expect(track).toHaveBeenCalledWith('editor_parallelize_tapped', { steps_count: 2 });
    expect(track).toHaveBeenCalledWith('editor_parallelize_succeeded', {
      tracks_count: 2,
      sequential_min: 15,
      parallel_min: 10,
    });
    expect(screen.getByText('10 хв замість 15')).toBeTruthy();
    expect(screen.getByTestId('steps-timeline')).toBeTruthy();
    expect(mockRouter.push).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('steps-revert'));

    expect(draft()?.steps).toEqual(DRAFT.steps);
    expect(draft()?.beforeParallel).toBeUndefined();
    expect(track).toHaveBeenCalledWith('editor_parallelize_reverted');
  });

  it('E4 · uncertain values open the E7 check', async () => {
    jest.mocked(parallelizeRecipe).mockResolvedValueOnce({
      result: { recipe: PROPOSAL, uncertain: [{ stepId: 's2', field: 'duration' }] },
      remaining: 4,
    });
    await renderScreen();

    await act(async () => {
      fireEvent.press(screen.getByTestId('steps-parallelize'));
    });

    expect(draft()?.review).toMatchObject({ source: 'parallelize', confirmed: [] });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/review/[draftId]',
      params: { draftId: 'd1', from: 'editor' },
    });
  });

  it('E4 · a failed layout keeps the steps and says so', async () => {
    jest.mocked(parallelizeRecipe).mockRejectedValueOnce(new AiError('offline'));
    await renderScreen();

    await act(async () => {
      fireEvent.press(screen.getByTestId('steps-parallelize'));
    });

    expect(draft()?.steps).toEqual(DRAFT.steps);
    expect(track).toHaveBeenCalledWith('editor_parallelize_failed', { reason: 'offline' });
    expect(useToastStore.getState().message).toBe('Не вдалося розкласти — спробуй ще');
  });

  it('J1 · a subscriber at the daily limit gets the limit toast', async () => {
    jest.mocked(parallelizeRecipe).mockRejectedValueOnce(new AiError('limit_reached', 50));
    await renderScreen();

    await act(async () => {
      fireEvent.press(screen.getByTestId('steps-parallelize'));
    });

    expect(draft()?.steps).toEqual(DRAFT.steps);
    expect(track).toHaveBeenCalledWith('ai_limit_reached');
  });

  it('J1 · without a subscription the layout opens J1 and does not call the server', async () => {
    useSubscriptionStore.setState({ activeUntil: null });
    await renderScreen();

    await act(async () => {
      fireEvent.press(screen.getByTestId('steps-parallelize'));
    });

    expect(parallelizeRecipe).not.toHaveBeenCalled();
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'ai_feature' },
    });
  });

  it('J1 · «Опублікувати» into a full book opens J1 and publishes nothing yet', async () => {
    useSubscriptionStore.setState({ activeUntil: null });
    // Ten saved recipes fill the free book.
    useSavedRecipesStore.setState({
      byId: Object.fromEntries(Array.from({ length: 10 }, (_, index) => [`saved-${index}`, 1])),
    });
    await renderScreen();

    await act(async () => {
      fireEvent.press(screen.getByTestId('steps-publish'));
    });

    expect(useOwnRecipesStore.getState().byId.d1).toBeUndefined();
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/paywall',
      params: { trigger: 'book_limit' },
    });
  });
});
