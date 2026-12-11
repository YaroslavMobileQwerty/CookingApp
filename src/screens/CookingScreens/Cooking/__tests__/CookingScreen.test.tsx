import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AUTO_ADVANCE_MS } from '~/domain/cooking/constants';
import { recipe, step, timerStep } from '~/domain/recipe/__tests__/fixtures';
import { CookingScreen } from '~/screens/CookingScreens/Cooking';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { useCookingSessionStore } from '~/shared/store/cookingSession';
import { useHistoryStore } from '~/shared/store/history';

const mockRouter = {
  back: jest.fn(),
  replace: jest.fn(),
  dismissTo: jest.fn(),
  navigate: jest.fn(),
  canGoBack: jest.fn(() => true),
};
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  usePreventRemove: jest.fn(),
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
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

const omelette = recipe('omelette', [
  step('whisk', { title: 'Збий яйця' }),
  timerStep('fry', 120, { title: 'Смаж омлет', dependsOn: ['whisk'], trackId: 't2' }),
  step('serve', { title: 'Подавай', dependsOn: ['fry'] }),
]);

const start = () => {
  const sessionId = useCookingSessionStore.getState().start({
    recipes: [{ recipe: omelette, servings: 2 }],
    doneStepIds: [],
    checkedItems: 0,
    notificationsEnabled: true,
  });
  mockParams = { sessionId };
  return sessionId;
};

const renderScreen = async () => {
  await render(
    <GestureHandlerRootView>
      <CookingScreen />
    </GestureHandlerRootView>,
  );
  await fireEvent(screen.getByTestId('cooking-pager-area'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 700 } },
  });
};

const status = (stepId: string) => useCookingSessionStore.getState().session?.steps[stepId]?.status;

describe('CookingScreen', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    useCookingSessionStore.getState().clear();
  });

  afterEach(() => {
    useCookingSessionStore.getState().clear();
    jest.useRealTimers();
  });

  it('shows a way home when the session is gone', async () => {
    mockParams = { sessionId: 'missing' };
    await render(<CookingScreen />);

    expect(screen.getByTestId('cooking-missing')).toBeTruthy();
    await fireEvent.press(screen.getByText(i18n.t('cooking.toHome')));
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
  });

  it('F2 · a step photo on the device replaces the big icon; a missing file keeps the icon', async () => {
    const photographed = recipe('photographed', [
      step('a', { title: 'Наріж', photo: { file: 'file:///photos/a.jpg' } }),
      step('b', { title: 'Змішай', photo: { file: 'steps/b.jpg' }, dependsOn: ['a'] }),
    ]);
    const sessionId = useCookingSessionStore.getState().start({
      recipes: [{ recipe: photographed, servings: 2 }],
      doneStepIds: [],
      checkedItems: 0,
      notificationsEnabled: true,
    });
    mockParams = { sessionId };
    await renderScreen();

    expect(screen.getByTestId('step-photo')).toBeTruthy();
    expect(screen.getByRole('image', { name: 'Наріж' })).toBeTruthy();
    expect(screen.queryAllByTestId('step-photo')).toHaveLength(1);
  });

  it('F2 · «Готово» completes the step and moves to the next one after 350 ms', async () => {
    start();
    await renderScreen();

    expect(screen.getByTestId('step-page-whisk')).toBeTruthy();
    // The line under «Крок N / M» stands at the first step's share.
    const [firstLine] = screen.getAllByTestId('step-progress');
    expect(firstLine?.props.accessibilityValue.now).toBeGreaterThan(0);
    await fireEvent.press(screen.getAllByTestId('step-done')[0]!);
    expect(status('whisk')).toBe('done');
    expect(track).toHaveBeenCalledWith(
      'cooking_step_completed',
      expect.objectContaining({ step_id: 'whisk', step_index: 0 }),
    );

    await act(() => jest.advanceTimersByTime(AUTO_ADVANCE_MS));
    expect(track).toHaveBeenCalledWith('cooking_step_viewed', {
      step_id: 'fry',
      step_index: 1,
      method: 'auto',
    });
  });

  it('F2 · a timer step starts its timer and the block opens', async () => {
    start();
    useCookingSessionStore.getState().completeStep('whisk', 3);
    await renderScreen();

    await fireEvent.press(screen.getByTestId('step-start-timer'));

    expect(status('fry')).toBe('running');
    expect(track).toHaveBeenCalledWith(
      'timer_started',
      expect.objectContaining({ step_id: 'fry' }),
    );
    expect(track).toHaveBeenCalledWith('timers_block_toggled', {
      expanded: true,
      source: 'timer_started',
    });
    expect(screen.getByTestId('timer-card-fry')).toBeTruthy();
  });

  it('F2 · «+» adds a timer named after the step on screen; the step stays as it was', async () => {
    start();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('cooking-timer-add'));
    expect(track).toHaveBeenCalledWith('quick_timer_opened', { source: 'cooking' });
    expect(screen.getByTestId('step-timer-sheet')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('step-timer-preset-300'));
    await fireEvent.press(screen.getByTestId('step-timer-start'));

    const session = useCookingSessionStore.getState().session;
    const quick = Object.entries(session?.quick ?? {});
    expect(quick).toHaveLength(1);
    expect(quick[0]?.[1]).toEqual({ process: 'other', label: 'Збий яйця' });
    expect(session?.steps[quick[0]?.[0] ?? '']?.status).toBe('running');
    expect(status('whisk')).toBe('todo');
    expect(track).toHaveBeenCalledWith('quick_timer_started', {
      process: 'other',
      duration_sec: 300,
      during_cooking: true,
    });
  });

  it('F2 · a step waiting for a running timer asks first', async () => {
    start();
    useCookingSessionStore.getState().completeStep('whisk', 3);
    useCookingSessionStore.getState().startTimer('fry');
    await renderScreen();

    await fireEvent.press(screen.getAllByTestId('step-done').at(-1)!);
    expect(track).toHaveBeenCalledWith('dependency_prompt_shown', {
      step_id: 'serve',
      blocking_step_id: 'fry',
    });

    await fireEvent.press(screen.getByTestId('dependency-stop'));
    expect(track).toHaveBeenCalledWith('dependency_prompt_resolved', { choice: 'stop_timer' });
    expect(status('fry')).toBe('done');
    expect(status('serve')).toBe('done');
  });

  it('F4 · a ringing timer opens the block; a tap acknowledges it', async () => {
    start();
    useCookingSessionStore.getState().completeStep('whisk', 3);
    useCookingSessionStore.getState().startTimer('fry');
    await renderScreen();

    await act(() => jest.advanceTimersByTime(121_000));
    // F4 · the block opened by itself; the card is the button now.
    expect(track).toHaveBeenCalledWith('timers_block_toggled', {
      expanded: true,
      source: 'timer_rang',
    });
    await fireEvent.press(screen.getByTestId('timer-card-fry'));

    expect(status('fry')).toBe('done');
    expect(track).toHaveBeenCalledWith(
      'timer_acknowledged',
      expect.objectContaining({ step_id: 'fry', source: 'card' }),
    );
  });

  it('F2 · «×» opens F6; «Згорнути» leaves while the session goes on', async () => {
    const sessionId = start();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('cooking-close'));
    expect(track).toHaveBeenCalledWith('cooking_exit_opened', { steps_done: 0, timers_running: 0 });

    await fireEvent.press(screen.getByTestId('exit-minimize'));
    expect(track).toHaveBeenCalledWith('cooking_minimized', { timers_running: 0 });
    expect(mockRouter.back).toHaveBeenCalled();
    expect(useCookingSessionStore.getState().session?.id).toBe(sessionId);
    expect(useCookingSessionStore.getState().session?.status).toBe('active');
  });

  it('F2 · «Завершити готування» on the last page closes the session and opens F7', async () => {
    const sessionId = start();
    ['whisk', 'serve'].forEach(id => useCookingSessionStore.getState().completeStep(id, 1));
    useCookingSessionStore.getState().skip('fry');
    await renderScreen();

    await fireEvent.press(screen.getByTestId('final-finish'));

    expect(track).toHaveBeenCalledWith('cooking_finished', expect.any(Object));
    expect(mockRouter.replace).toHaveBeenCalledWith({
      pathname: '/cook/[sessionId]/finish',
      params: { sessionId },
    });
    expect(useHistoryStore.getState().entries.map(entry => entry.sessionId)).toContain(sessionId);
  });

  it('F6 · «Завершити готування» closes at once, with a timer running and no confirmation', async () => {
    start();
    useCookingSessionStore.getState().completeStep('whisk', 1);
    useCookingSessionStore.getState().startTimer('fry');
    await renderScreen();

    await fireEvent.press(screen.getByTestId('cooking-close'));
    await fireEvent.press(screen.getByTestId('exit-finish'));

    expect(track).toHaveBeenCalledWith(
      'cooking_abandoned',
      expect.objectContaining({ timers_running: 1 }),
    );
    expect(useCookingSessionStore.getState().session?.status).not.toBe('active');
  });

  describe('F10 · a session of quick timers only', () => {
    const eggs = { process: 'boil' as const, label: 'яйця', durationSec: 60 };
    const startQuick = () => {
      const sessionId = useCookingSessionStore.getState().startQuickTimer(eggs);
      mockParams = { sessionId };
      return useCookingSessionStore.getState().session?.timers[0] ?? '';
    };

    it('shows no steps and no «Усі кроки», the block open; F3 has no «Перейти до кроку»', async () => {
      const stepId = startQuick();
      await render(
        <GestureHandlerRootView>
          <CookingScreen />
        </GestureHandlerRootView>,
      );

      expect(screen.getByText('Швидкий таймер')).toBeTruthy();
      expect(screen.queryByTestId('cooking-plan')).toBeNull();
      expect(screen.queryByTestId('cooking-pager-area')).toBeNull();

      await fireEvent.press(screen.getByTestId(`timer-card-${stepId}`));
      expect(track).toHaveBeenCalledWith(
        'timer_detail_opened',
        expect.objectContaining({ step_id: stepId, source: 'tap' }),
      );
      expect(screen.getByTestId('detail-finish-early')).toBeTruthy();
      expect(screen.queryByTestId('detail-go-to-step')).toBeNull();
      expect(screen.queryByText('Скасувати таймер')).toBeNull();
    });

    it('goes back by itself once the last timer is acknowledged, with no F7 and no history', async () => {
      const stepId = startQuick();
      const sessionId = mockParams.sessionId;
      await render(
        <GestureHandlerRootView>
          <CookingScreen />
        </GestureHandlerRootView>,
      );

      await act(() => jest.advanceTimersByTime(61_000));
      await fireEvent.press(screen.getByTestId(`timer-card-${stepId}`));

      expect(useCookingSessionStore.getState().session?.status).not.toBe('active');
      expect(mockRouter.back).toHaveBeenCalled();
      expect(mockRouter.replace).not.toHaveBeenCalled();
      expect(useHistoryStore.getState().entries.map(entry => entry.sessionId)).not.toContain(
        sessionId,
      );
    });

    it('«назад» leaves at once, without F6, and the timer runs on', async () => {
      startQuick();
      await render(
        <GestureHandlerRootView>
          <CookingScreen />
        </GestureHandlerRootView>,
      );

      expect(screen.queryByTestId('cooking-close')).toBeNull();
      await fireEvent.press(screen.getByTestId('cooking-back'));

      expect(screen.queryByTestId('exit-finish')).toBeNull();
      expect(track).toHaveBeenCalledWith('cooking_minimized', { timers_running: 1 });
      expect(mockRouter.back).toHaveBeenCalled();
      expect(useCookingSessionStore.getState().session?.status).toBe('active');
    });
  });

  it('F5 · a row in «Усі кроки» moves the pager there', async () => {
    start();
    await renderScreen();

    await fireEvent.press(screen.getByTestId('cooking-plan'));
    expect(track).toHaveBeenCalledWith('cooking_plan_opened', { step_index: 0 });

    await fireEvent.press(screen.getByTestId('plan-row-serve'));
    expect(track).toHaveBeenCalledWith('cooking_plan_step_tapped', {
      step_id: 'serve',
      step_index: 2,
      status: 'todo',
    });
    expect(track).toHaveBeenCalledWith('cooking_step_viewed', {
      step_id: 'serve',
      step_index: 2,
      method: 'plan',
    });
  });
});
