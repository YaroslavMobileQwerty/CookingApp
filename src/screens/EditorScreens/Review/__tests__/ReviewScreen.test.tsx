import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { applyParallel, emptyDraft, type RecipeDraft } from '~/domain/recipe/draft';
import type { Step } from '~/domain/recipe/types';
import { ReviewScreen } from '~/screens/EditorScreens/Review';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useAuthStore } from '~/shared/store/auth';
import { useDraftsStore } from '~/shared/store/drafts';
import { flushDelayedWrites } from '~/shared/store/persist';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';

const mockRouter = {
  push: jest.fn(),
  back: jest.fn(),
  dismiss: jest.fn(),
  dismissAll: jest.fn(),
  replace: jest.fn(),
};
// E4 opens the review over the editor with `from=editor`; E5 and E6 open it without.
let mockParams: { draftId: string; from?: string } = { draftId: 'd1', from: 'editor' };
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

const step = (values: Partial<Step> & Pick<Step, 'id' | 'title'>): Step => ({
  trackId: 'track-pot',
  text: '',
  process: 'boil',
  attention: 'passive',
  dependsOn: [],
  ingredientIds: [],
  ...values,
});

const SEQUENTIAL: RecipeDraft = {
  ...emptyDraft({ id: 'd1', method: 'manual', now: 1, visibility: 'public', locale: 'uk' }),
  title: 'Паста з соусом',
  step: 'steps',
  tracks: [{ id: 'track-pot', kind: 'pot', label: 'Каструля' }],
  steps: [
    step({ id: 's1', title: 'Зварити пасту', durationSec: 600 }),
    step({ id: 's2', title: 'Зробити соус', durationSec: 300, dependsOn: ['s1'] }),
  ],
};

// What E4 leaves after «Розкласти паралельно» with two unsure values.
const DRAFT: RecipeDraft = {
  ...applyParallel(SEQUENTIAL, {
    tracks: [
      { id: 'track-pot', kind: 'pot', label: 'Каструля' },
      { id: 'track-pan', kind: 'pan', label: 'Сковорідка' },
    ],
    steps: [
      step({ id: 's1', title: 'Зварити пасту', durationSec: 600 }),
      step({ id: 's2', title: 'Зробити соус', durationSec: 300, trackId: 'track-pan' }),
    ],
  }),
  review: {
    source: 'parallelize',
    marks: [
      { stepId: 's2', field: 'duration', note: 'Соус може зайняти більше' },
      { stepId: 's2', field: 'track' },
    ],
    confirmed: [],
    changed: 0,
  },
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
        <ReviewScreen />
      </GestureHandlerRootView>
    </QueryClientProvider>,
  );

describe('ReviewScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  // The draft is written to the device a second after a change; tests write it at once.
  afterEach(flushDelayedWrites);

  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { draftId: 'd1', from: 'editor' };
    useDraftsStore.setState({ byId: { d1: DRAFT } });
    useOwnRecipesStore.setState({ byId: {} });
    useAuthStore.setState({ status: 'ready', user: { id: 'u1', isAnonymous: false } });
  });

  it('E7 · unsure values are highlighted and «Підтвердити» does not wait for them', async () => {
    await renderScreen();

    expect(screen.getByTestId('review-step-s2-duration')).toBeEnabled();
    expect(screen.getByTestId('review-step-s2-track')).toBeEnabled();
    expect(screen.queryByTestId('review-step-s1-duration')).toBeNull();
    expect(screen.getByTestId('review-step-s1-duration-text')).toBeTruthy();
    expect(screen.getByTestId('review-unsure')).toHaveTextContent(
      'У пунктирі — те, в чому AI не впевнений: 2',
    );
    expect(screen.getByText('Підтвердити')).toBeTruthy();
    expect(screen.getByTestId('review-save')).toBeEnabled();
  });

  it('E7 · the recipe reads as a page: title, time, servings, lanes and what is needed', async () => {
    useDraftsStore.setState({
      byId: {
        d1: {
          ...DRAFT,
          ingredients: [{ id: 'i1', name: 'Паста', amount: 200, unit: 'g', optional: false }],
        },
      },
    });
    await renderScreen();

    expect(screen.getByTestId('review-title')).toHaveTextContent('Паста з соусом');
    expect(screen.getByTestId('review-meta')).toHaveTextContent('10 хв · 2 порції · 2 доріжки');
    expect(screen.getByText('Що треба')).toBeTruthy();
    expect(screen.getByTestId('review-ingredient-i1')).toBeTruthy();
    expect(screen.getByText('Як готуємо')).toBeTruthy();
  });

  it('E7 · a corrected duration is kept and counted as changed', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('review-step-s2-duration'));
    expect(screen.getByText('Соус може зайняти більше')).toBeTruthy();
    expect(screen.getByTestId('confirm-field-timer').props.accessibilityState).toEqual(
      expect.objectContaining({ checked: true }),
    );
    await fireEvent.press(screen.getByTestId('confirm-field-time-preset-600'));
    await fireEvent.press(screen.getByTestId('confirm-field-ok'));

    expect(draft()?.steps[1]?.durationSec).toBe(600);
    expect(draft()?.review).toMatchObject({ confirmed: ['s2:duration'], changed: 1 });
    expect(track).toHaveBeenCalledWith('review_field_confirmed', {
      field: 'duration',
      changed: true,
    });
    expect(screen.getByTestId('review-save')).toBeEnabled();
  });

  it('E7 · «Без таймера» in the dotted frame: the «Таймер» switch is off, on it offers the time', async () => {
    const withoutTimer = {
      ...DRAFT,
      steps: DRAFT.steps.map(item =>
        item.id === 's2' ? { ...item, durationSec: undefined } : item,
      ),
    };
    useDraftsStore.setState({ byId: { d1: withoutTimer } });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('review-step-s2-duration'));
    // Off by default: no time to choose until the switch is on.
    expect(screen.queryByTestId('confirm-field-time-preset-180')).toBeNull();
    await fireEvent.press(screen.getByTestId('confirm-field-timer'));
    // On, with no time yet: «Гаразд» waits for one.
    expect(screen.getByTestId('confirm-field-ok')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('confirm-field-time-preset-180'));
    await fireEvent.press(screen.getByTestId('confirm-field-ok'));
    expect(draft()?.steps[1]?.durationSec).toBe(180);
    expect(draft()?.review).toMatchObject({ confirmed: ['s2:duration'], changed: 1 });
  });

  it('E7 · «Без таймера» kept as it is only takes the highlight off', async () => {
    useDraftsStore.setState({
      byId: {
        d1: {
          ...DRAFT,
          steps: DRAFT.steps.map(item =>
            item.id === 's2' ? { ...item, durationSec: undefined } : item,
          ),
        },
      },
    });
    await renderScreen();

    await fireEvent.press(screen.getByTestId('review-step-s2-duration'));
    await fireEvent.press(screen.getByTestId('confirm-field-ok'));
    expect(draft()?.steps[1]?.durationSec).toBeUndefined();
    expect(draft()?.review).toMatchObject({ confirmed: ['s2:duration'], changed: 0 });
    expect(track).toHaveBeenCalledWith('review_field_confirmed', {
      field: 'duration',
      changed: false,
    });
  });

  it('E7 · switching «Таймер» off takes the timer off the step', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('review-step-s2-duration'));
    await fireEvent.press(screen.getByTestId('confirm-field-timer'));
    await fireEvent.press(screen.getByTestId('confirm-field-ok'));

    expect(draft()?.steps[1]?.durationSec).toBeUndefined();
    expect(draft()?.review).toMatchObject({ confirmed: ['s2:duration'], changed: 1 });
  });

  it('E7 · «Підтвердити» puts the recipe in the book at once, highlights and all', async () => {
    await renderScreen();

    await act(async () => {
      fireEvent.press(screen.getByTestId('review-save'));
    });

    expect(useOwnRecipesStore.getState().byId.d1?.tracks).toHaveLength(2);
    expect(track).toHaveBeenCalledWith('review_saved', {
      source: 'parallelize',
      uncertain_count: 2,
      changed_count: 0,
    });
    expect(mockRouter.dismissAll).toHaveBeenCalled();
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/recipe/[id]',
      params: { id: 'd1' },
    });
  });

  it('E7 · «Доріжки» shows the timeline', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByText('Доріжки'));

    expect(screen.getByTestId('review-timeline')).toBeTruthy();
    expect(track).toHaveBeenCalledWith('review_view_changed', { view: 'timeline' });
  });

  it('E7 · after E4, «Відкинути» returns the steps as they were and goes back', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('review-close'));
    await fireEvent.press(screen.getByTestId('discard-confirm'));

    expect(draft()?.steps).toEqual(SEQUENTIAL.steps);
    expect(draft()?.review).toBeUndefined();
    expect(track).toHaveBeenCalledWith('review_discarded', { source: 'parallelize' });
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('E7 · after E4, «Редагувати» goes back to the steps', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByTestId('review-edit'));

    expect(track).toHaveBeenCalledWith('review_edit_tapped', { source: 'parallelize' });
    expect(mockRouter.back).toHaveBeenCalled();
    expect(draft()?.review).toBeDefined();
  });

  const openAfterGeneration = () => {
    mockParams = { draftId: 'd1' };
    useDraftsStore.setState({
      byId: {
        d1: {
          ...DRAFT,
          method: 'ai',
          review: { source: 'ai', marks: DRAFT.review?.marks ?? [], confirmed: [], changed: 0 },
        },
      },
    });
  };

  it('E7 · after E6, «Редагувати» opens the editor on top, so «Назад» returns to the review', async () => {
    openAfterGeneration();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('review-edit'));

    expect(track).toHaveBeenCalledWith('review_edit_tapped', { source: 'ai' });
    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/editor/[id]/basics',
      params: { id: 'd1', from: 'review' },
    });
    expect(mockRouter.replace).not.toHaveBeenCalled();
    expect(draft()?.step).toBe('basics');
  });

  it('E7 · after E6, «Згенерувати ще раз» returns to the same request and drops this answer', async () => {
    openAfterGeneration();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('review-regenerate'));

    expect(track).toHaveBeenCalledWith('review_regenerate_tapped');
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/generate',
      params: { from: 'review' },
    });
    expect(draft()).toBeUndefined();
  });
});
