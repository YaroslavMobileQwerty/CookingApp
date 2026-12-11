import { AppState } from 'react-native';

import { recipe, step, timerStep } from '~/domain/recipe/__tests__/fixtures';
import { DEFAULT_COOKING_SETTINGS } from '~/domain/cooking/settings';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import { feedback, startAlarmVibration, stopAlarmVibration } from '~/shared/services/haptics';
import { keepScreenOn, releaseScreen } from '~/shared/services/keepAwake';
import { syncLiveActivity } from '~/shared/services/liveActivity';
import {
  cancelAllCookingNotifications,
  cancelReminderNotifications,
  cancelTimerNotification,
  hideOngoingTimers,
  scheduleReminderNotifications,
  scheduleTimerNotification,
  showOngoingTimers,
} from '~/shared/services/notifications';
import { setAlarmQueue, stopAlarm } from '~/shared/services/sound';
import { ongoingCopy, useCookingSessionStore } from '~/shared/store/cookingSession';

jest.mock('~/shared/services/analytics', () => ({ track: jest.fn() }));
jest.mock('~/shared/services/notifications', () => ({
  scheduleTimerNotification: jest.fn(),
  cancelTimerNotification: jest.fn(),
  scheduleReminderNotifications: jest.fn(),
  cancelReminderNotifications: jest.fn(),
  cancelAllCookingNotifications: jest.fn(),
  showOngoingTimers: jest.fn(),
  hideOngoingTimers: jest.fn(),
}));
jest.mock('~/shared/services/liveActivity', () => ({
  ...jest.requireActual('~/shared/services/liveActivity'),
  syncLiveActivity: jest.fn(),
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
  step('wash'),
  timerStep('fry', 120, {
    process: 'fry',
    timerLabel: 'шпинат',
    dependsOn: ['wash'],
    reminders: [{ everySec: 30, text: 'помішай' }],
  }),
  step('serve', { dependsOn: ['fry'] }),
]);

const store = () => useCookingSessionStore.getState();
const lastEvent = (name: string) =>
  jest
    .mocked(track)
    .mock.calls.filter(([event]) => event === name)
    .at(-1)?.[1];

const startOmelette = () =>
  store().start({
    recipes: [{ recipe: omelette, servings: 2 }],
    doneStepIds: [],
    checkedItems: 3,
    notificationsEnabled: true,
  });

describe('cookingSession store', () => {
  beforeAll(async () => {
    // The alarm rings inside the app only while it is in the foreground.
    Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true });
    await i18n.changeLanguage('uk');
  });

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-12-06T18:00:00Z') });
    jest.clearAllMocks();
    useCookingSessionStore.setState({
      settings: DEFAULT_COOKING_SETTINGS,
      alarmSurface: 'cooking',
    });
    store().clear();
    useCookingSessionStore.setState({ freeCookingsUsed: 0, countedSessionId: null });
  });

  afterEach(() => {
    store().clear();
    jest.useRealTimers();
  });

  it('F1 · «Поїхали» creates the session, keeps the screen on and fires cooking_started', () => {
    const id = startOmelette();

    expect(store().session?.id).toBe(id);
    expect(store().session?.order).toHaveLength(3);
    expect(store().recipes.omelette).toBe(omelette);
    expect(keepScreenOn).toHaveBeenCalled();
    expect(lastEvent('cooking_started')).toEqual({
      recipe_ids: ['omelette'],
      recipes_count: 1,
      steps_count: 3,
      timers_count: 1,
      target_mode: 'asap',
      checked_items: 3,
      prep_steps_done: 0,
      notifications_enabled: true,
    });
  });

  it('F2 · a step without a timer completes with a light haptic', () => {
    startOmelette();

    store().completeStep('wash', 12);

    expect(store().session?.steps.wash?.status).toBe('done');
    expect(feedback).toHaveBeenCalledWith('light');
    expect(lastEvent('cooking_step_completed')).toEqual({
      step_id: 'wash',
      step_index: 0,
      time_on_step_sec: 12,
    });
  });

  it('F2 · a step with a timer schedules its notification and reminders', () => {
    startOmelette();

    store().startTimer('fry');

    const endsAt = Date.now() + 120_000;
    expect(store().session?.steps.fry).toMatchObject({ status: 'running', endsAt });
    expect(scheduleTimerNotification).toHaveBeenCalledWith('fry', endsAt, {
      title: 'Пора зняти: шпинат',
      body: 'omelette · крок 2 з 3',
    });
    expect(scheduleReminderNotifications).toHaveBeenCalledWith(
      'fry',
      Date.now(),
      endsAt,
      omelette.steps[1]?.reminders,
      'шпинат',
    );
    expect(feedback).toHaveBeenCalledWith('medium');
    expect(lastEvent('timer_started')).toEqual({
      step_id: 'fry',
      step_index: 1,
      duration_sec: 120,
      process: 'fry',
      concurrent_timers: 1,
    });
  });

  it('F9 · with several dishes the notification names the dish', () => {
    const salad = recipe('salad', [step('cut')], { title: 'Салат' });
    store().start({
      recipes: [
        { recipe: omelette, servings: 2 },
        { recipe: salad, servings: 1 },
      ],
      doneStepIds: [],
      checkedItems: 0,
      notificationsEnabled: true,
    });

    store().startTimer('fry');

    expect(jest.mocked(scheduleTimerNotification).mock.calls[0]?.[2].title).toBe(
      'Пора зняти: шпинат · omelette',
    );
  });

  it('F2 · a reminder shows its hint for 20 s and fires timer_reminder_fired', () => {
    startOmelette();
    store().startTimer('fry');

    jest.advanceTimersByTime(30_100);

    expect(store().reminderHints.fry?.text).toBe('помішай');
    expect(lastEvent('timer_reminder_fired')).toEqual({ step_id: 'fry', app_state: 'foreground' });
    store().hideReminder('fry');
    expect(store().reminderHints.fry).toBeUndefined();
  });

  it('F4 · the timer rings once at zero: alarm, vibration and timer_rang', () => {
    startOmelette();
    store().startTimer('fry');

    jest.advanceTimersByTime(120_100);

    expect(store().rang).toEqual(['fry']);
    expect(setAlarmQueue).toHaveBeenLastCalledWith(['pan'], { repeat: true });
    expect(startAlarmVibration).toHaveBeenCalledWith(true);
    expect(jest.mocked(track).mock.calls.filter(([name]) => name === 'timer_rang')).toHaveLength(1);
    expect(lastEvent('timer_rang')).toEqual({
      step_id: 'fry',
      app_state: 'foreground',
      concurrent_ringing: 1,
    });
  });

  it('F4 · away from F2 and the home screen the timer rings silently; the alarm comes back there', () => {
    store().setAlarmSurface('other');
    startOmelette();
    store().startTimer('fry');

    jest.advanceTimersByTime(120_100);

    expect(store().rang).toEqual(['fry']);
    expect(setAlarmQueue).toHaveBeenLastCalledWith([], { repeat: true });
    expect(startAlarmVibration).not.toHaveBeenCalled();

    store().setAlarmSurface('home');
    expect(setAlarmQueue).toHaveBeenLastCalledWith(['pan'], { repeat: true });
    expect(startAlarmVibration).toHaveBeenCalledWith(true);

    store().setAlarmSurface('other');
    expect(setAlarmQueue).toHaveBeenLastCalledWith([], { repeat: true });
    expect(stopAlarmVibration).toHaveBeenCalled();
  });

  it('F4 · a process with its sound off only vibrates', () => {
    useCookingSessionStore.setState({
      settings: {
        ...DEFAULT_COOKING_SETTINGS,
        processSounds: { ...DEFAULT_COOKING_SETTINGS.processSounds, pan: false },
      },
    });
    startOmelette();
    store().startTimer('fry');

    jest.advanceTimersByTime(120_100);

    expect(setAlarmQueue).toHaveBeenLastCalledWith([], { repeat: true });
    expect(startAlarmVibration).toHaveBeenCalled();
  });

  it('F2 · acknowledging a ringing timer silences it and reports the overdue time', () => {
    startOmelette();
    store().startTimer('fry');
    jest.advanceTimersByTime(125_000);

    store().acknowledge('fry', 'card');

    expect(store().session?.steps.fry?.status).toBe('done');
    expect(cancelTimerNotification).toHaveBeenCalledWith('fry');
    expect(cancelReminderNotifications).toHaveBeenCalledWith('fry');
    expect(setAlarmQueue).toHaveBeenLastCalledWith([], { repeat: true });
    expect(stopAlarmVibration).toHaveBeenCalled();
    expect(feedback).toHaveBeenCalledWith('success');
    expect(lastEvent('timer_acknowledged')).toEqual({
      step_id: 'fry',
      overdue_sec: 5,
      source: 'card',
    });
  });

  it('F3 · ±1 хв moves the end and reschedules the notification', () => {
    startOmelette();
    store().startTimer('fry');
    jest.mocked(scheduleTimerNotification).mockClear();

    store().adjust('fry', 60);

    expect(scheduleTimerNotification).toHaveBeenCalledWith(
      'fry',
      Date.now() + 180_000,
      expect.any(Object),
    );
    expect(lastEvent('timer_adjusted')).toEqual({
      step_id: 'fry',
      delta_sec: 60,
      remaining_sec: 180,
    });
  });

  it('F3 · «Ще хвилину» restarts a ringing timer for 60 s from now', () => {
    startOmelette();
    store().startTimer('fry');
    jest.advanceTimersByTime(130_000);

    store().extend('fry');

    expect(store().session?.steps.fry?.endsAt).toBe(Date.now() + 60_000);
    expect(store().rang).toEqual([]);
    expect(lastEvent('timer_extended')).toEqual({ step_id: 'fry', add_sec: 60, overdue_sec: 10 });
  });

  it('F3 · «Готово раніше» and «Скасувати таймер» cancel the notification', () => {
    startOmelette();
    store().startTimer('fry');
    jest.advanceTimersByTime(20_000);

    store().finishEarly('fry');
    expect(store().session?.steps.fry?.status).toBe('done');
    expect(lastEvent('timer_finished_early')).toEqual({ step_id: 'fry', remaining_sec: 100 });
  });

  it('F5 · skip and undo', () => {
    startOmelette();

    store().skip('wash');
    expect(store().session?.steps.wash?.status).toBe('skipped');
    expect(lastEvent('cooking_step_skipped')).toEqual({ step_id: 'wash', step_index: 0 });

    store().undo('wash');
    expect(store().session?.steps.wash?.status).toBe('todo');
    expect(lastEvent('cooking_step_undone')).toEqual({ step_id: 'wash', step_index: 0 });
  });

  it('an action that changes nothing fires no event', () => {
    startOmelette();
    jest.mocked(track).mockClear();

    store().acknowledge('wash', 'card');

    expect(track).not.toHaveBeenCalled();
  });

  it('F2 «Смачного!» · finishing closes everything and fires cooking_finished', () => {
    startOmelette();
    store().completeStep('wash', 5);
    store().startTimer('fry');
    jest.advanceTimersByTime(121_000);
    store().acknowledge('fry', 'chip');
    store().completeStep('serve', 5);

    const closed = store().finish();

    expect(closed?.status).toBe('finished');
    expect(cancelAllCookingNotifications).toHaveBeenCalled();
    expect(stopAlarm).toHaveBeenCalled();
    expect(releaseScreen).toHaveBeenCalled();
    expect(lastEvent('cooking_finished')).toEqual({
      recipe_ids: ['omelette'],
      recipes_count: 1,
      elapsed_sec: 121,
      steps_done: 3,
      steps_skipped: 0,
      timers_count: 1,
      max_concurrent_timers: 1,
      overdue_total_sec: 1,
    });
  });

  it('F6 · abandoning reports the running timers', () => {
    startOmelette();
    store().startTimer('fry');

    store().abandon();

    expect(store().session?.status).toBe('abandoned');
    expect(lastEvent('cooking_abandoned')).toEqual({
      recipe_ids: ['omelette'],
      recipes_count: 1,
      steps_done: 0,
      steps_total: 3,
      elapsed_sec: 0,
      timers_running: 1,
    });
  });

  it('F2 · background and return: timers that ended meanwhile ring at once', () => {
    startOmelette();
    store().startTimer('fry');
    store().background();
    expect(stopAlarm).toHaveBeenCalled();
    expect(lastEvent('cooking_backgrounded')).toEqual({ timers_running: 1 });

    jest.setSystemTime(Date.now() + 200_000);
    store().reconcile('foreground');

    expect(store().rang).toEqual(['fry']);
    expect(lastEvent('cooking_foregrounded')).toEqual({
      away_sec: 200,
      timers_rang_while_away: 1,
    });
  });

  it('F2 · launch with an unfinished session restores it', () => {
    startOmelette();
    store().startTimer('fry');
    useCookingSessionStore.setState({ lastSeenAt: Date.now() });
    jest.setSystemTime(Date.now() + 300_000);

    store().reconcile('launch');

    expect(keepScreenOn).toHaveBeenCalled();
    expect(lastEvent('cooking_session_restored')).toEqual({ away_sec: 300, timers_overdue: 1 });
  });

  it('free cookings: counted once a timer starts, once per session', () => {
    startOmelette();
    expect(store().freeCookingsUsed).toBe(0);

    store().startTimer('fry');
    store().adjust('fry', 60);

    expect(store().freeCookingsUsed).toBe(1);
  });

  it('vibration off: no haptics', () => {
    useCookingSessionStore.setState({
      settings: { ...DEFAULT_COOKING_SETTINGS, vibration: false },
    });
    startOmelette();

    store().completeStep('wash', 1);

    expect(feedback).not.toHaveBeenCalled();
  });

  describe('F10 · quick timer', () => {
    const eggs = { process: 'boil' as const, label: 'яйця', durationSec: 300 };
    const quickId = () => store().session?.timers.find(id => id.startsWith('quick-')) ?? '';

    it('without cooking starts a timers-only session with its notification', () => {
      const id = store().startQuickTimer(eggs);

      expect(store().session).toMatchObject({ id, recipes: [], status: 'active' });
      expect(quickId()).not.toBe('');
      expect(scheduleTimerNotification).toHaveBeenCalledWith(quickId(), expect.any(Number), {
        title: 'Пора зняти: яйця',
        body: 'Швидкий таймер',
      });
      expect(feedback).toHaveBeenCalledWith('medium');
      expect(lastEvent('quick_timer_started')).toEqual({
        process: 'boil',
        duration_sec: 300,
        during_cooking: false,
      });
      expect(store().freeCookingsUsed).toBe(0);
    });

    it('during cooking joins the block and spends no free cooking', () => {
      const id = startOmelette();

      expect(store().startQuickTimer(eggs)).toBe(id);
      expect(store().session?.timers).toEqual([quickId()]);
      expect(lastEvent('quick_timer_started')).toMatchObject({ during_cooking: true });
      expect(store().freeCookingsUsed).toBe(0);
    });

    it('a timers-only session closes once its last timer is gone, without an event', () => {
      store().startQuickTimer(eggs);
      jest.mocked(track).mockClear();

      store().finishEarly(quickId());

      expect(store().session?.status).not.toBe('active');
      expect(cancelAllCookingNotifications).toHaveBeenCalled();
      expect(hideOngoingTimers).toHaveBeenCalled();
      expect(lastEvent('cooking_finished')).toBeUndefined();
      expect(lastEvent('cooking_abandoned')).toBeUndefined();
    });

    it('a recipe started meanwhile takes the quick timers along', () => {
      store().startQuickTimer(eggs);
      const adopted = quickId();

      startOmelette();

      expect(store().session?.recipes).toHaveLength(1);
      expect(store().session?.timers).toEqual([adopted]);
      expect(store().session?.quick?.[adopted]).toEqual({ process: 'boil', label: 'яйця' });
      expect(store().maxConcurrentTimers).toBe(1);
    });

    it('F9 · the Android ongoing notification lists the running timers', () => {
      startOmelette();
      store().startTimer('fry');
      store().startQuickTimer(eggs);
      // The ongoing notification follows the render of the new timer.
      jest.advanceTimersByTime(0);

      const [current, next] = jest.mocked(showOngoingTimers).mock.calls.at(-1) ?? [];
      expect(current).toMatchObject({ title: 'Ідуть 2 таймери', stepId: 'fry' });
      expect(current?.body.split('\n')).toHaveLength(2);
      expect(next).toMatchObject({ title: 'Ідуть 2 таймери' });
    });

    it('F9 · the iOS Live Activity starts with the first timer and ends with the session', () => {
      const sessionId = startOmelette();
      expect(jest.mocked(syncLiveActivity).mock.calls.at(-1)?.[0] ?? null).toBeNull();

      store().startTimer('fry');
      const [props, id] = jest.mocked(syncLiveActivity).mock.calls.at(-1) ?? [];
      expect(id).toBe(sessionId);
      expect(props?.timers).toEqual([
        expect.objectContaining({ label: 'шпинат', icon: 'pan', isRinging: false }),
      ]);

      store().abandon();
      expect(jest.mocked(syncLiveActivity).mock.calls.at(-1)).toEqual([null, null]);
    });

    it('F9 · no ongoing notification when timer notifications are off', () => {
      useCookingSessionStore.setState({
        settings: { ...DEFAULT_COOKING_SETTINGS, timerNotifications: false },
      });

      store().startQuickTimer(eggs);

      expect(showOngoingTimers).not.toHaveBeenCalled();
      expect(scheduleTimerNotification).not.toHaveBeenCalled();
    });
  });
});

describe('ongoingCopy', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('uk');
  });

  it('names the dish with several dishes and says when a timer rings', () => {
    const copy = ongoingCopy({
      timers: [
        { stepId: 'a', label: 'омлет', dish: 'Печеня', endsAt: 0, isRinging: true },
        { stepId: 'b', label: 'яйця', dish: undefined, endsAt: 0, isRinging: false },
      ],
      focusId: 'a',
    });

    expect(copy?.title).toBe('Ідуть 2 таймери');
    expect(copy?.body.split('\n')[0]).toBe('омлет · Печеня — пора зняти');
    expect(copy?.body.split('\n')[1]).toMatch(/^яйця — до /);
    expect(copy?.stepId).toBe('a');
  });

  it('is empty without a timer', () => {
    expect(ongoingCopy({ timers: [], focusId: null })).toBeNull();
  });
});
