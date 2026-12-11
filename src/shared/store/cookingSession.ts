import { AppState } from 'react-native';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { ADJUST_STEP_SEC, REMINDER_HINT_MS } from '~/domain/cooking/constants';
import { plan } from '~/domain/cooking/planner';
import { type CookingSettings, DEFAULT_COOKING_SETTINGS } from '~/domain/cooking/settings';
import {
  isComplete,
  ringingTimers,
  runningTimers,
  stepCounts,
  totalOverdueSec,
} from '~/domain/cooking/selectors';
import {
  adoptQuickTimers,
  createTimersSession,
  isQuickTimer,
  isTimersOnly,
} from '~/domain/cooking/quickTimer';
import { createSession, reduce } from '~/domain/cooking/session';
import { overdueSec, remainingSec } from '~/domain/cooking/timers';
import type { CookingSession, QuickTimer, SessionAction } from '~/domain/cooking/types';
import { liveActivityView, type OngoingView, ongoingView, timerSpec } from '~/domain/cooking/view';
import type { Recipe, Step } from '~/domain/recipe/types';
import i18n from '~/shared/i18n';
import { track } from '~/shared/services/analytics';
import {
  feedback,
  reminderVibration,
  startAlarmVibration,
  stopAlarmVibration,
} from '~/shared/services/haptics';
import { keepScreenOn, releaseScreen } from '~/shared/services/keepAwake';
import { cookingActivityProps, syncLiveActivity } from '~/shared/services/liveActivity';
import {
  cancelAllCookingNotifications,
  cancelReminderNotifications,
  cancelTimerNotification,
  hideOngoingTimers,
  type OngoingCopy,
  scheduleReminderNotifications,
  scheduleTimerNotification,
  showOngoingTimers,
} from '~/shared/services/notifications';
import { recordCooking } from '~/shared/services/history';
import { configureSilentMode, playOnce, setAlarmQueue, stopAlarm } from '~/shared/services/sound';

import { sessionRecord } from './history';
import { persistOptions } from './persist';

// The cooking session store (.cursor/rules/cooking-engine.mdc, «One path for every change").
// Every change to a session, whichever control triggered it, goes through one action here:
//   1. reduce(session, action, now)
//   2. persist to MMKV (zustand persist)
//   3. notifications: schedule / reschedule / cancel
//   4. Live Activity (iOS)
//   5. haptics / sound
//   6. track(event)
// Cooking never awaits the network: the recipes are copied in at the start.

export type TimerSource = 'card' | 'chip' | 'detail' | 'mini_panel' | 'home_card' | 'notification';

export interface StartInput {
  recipes: { recipe: Recipe; servings: number }[];
  // F1 · prep steps ticked before «Поїхали».
  doneStepIds: string[];
  checkedItems: number;
  notificationsEnabled: boolean;
}

// F10 · «Запустити».
export interface QuickTimerInput extends QuickTimer {
  durationSec: number;
}

export interface StepRef {
  step: Step;
  recipe: Recipe;
  // The dish's place in the session: its ink.
  recipeIndex: number;
}

interface PersistedCooking {
  session: CookingSession | null;
  // Copies of the session's recipes, so cooking works without the network.
  recipes: Record<string, Recipe>;
  // Timers already reported as rung, so `timer_rang` fires once per ring.
  rang: string[];
  // Reminders already fired per step.
  remindersFired: Record<string, number>;
  maxConcurrentTimers: number;
  // When the app last went to the background or was last seen, for `away_sec`.
  lastSeenAt: number | null;
  // Free cookings used (F-cooking.md, assumption): counted once a timer starts or half the
  // steps are done.
  freeCookingsUsed: number;
  countedSessionId: string | null;
}

// F4 · where the alarm may sound (decision 11.12.2026): F2 and the home screen, both of which can
// silence it. Anywhere else in the app a ringing timer is silent and announced by a toast.
export type AlarmSurface = 'cooking' | 'home' | 'other';

interface CookingState extends PersistedCooking {
  // The screen in focus, as far as the alarm cares. Set by `useAlarmSurface`. Not persisted.
  alarmSurface: AlarmSurface;
  setAlarmSurface: (surface: AlarmSurface) => void;
  // A reminder hint («помішай») shown on a timer until this time. Not persisted.
  reminderHints: Record<string, { text: string; until: number }>;
  // I5 switches, handed in by useCookingLifecycle (a store does not import another store).
  settings: CookingSettings;
  setSettings: (settings: CookingSettings) => void;
  start: (input: StartInput) => string;
  startTimer: (stepId: string) => void;
  // F10: into the running session's block, or a new session with only timers. Returns its id.
  startQuickTimer: (input: QuickTimerInput) => string;
  completeStep: (stepId: string, timeOnStepSec: number) => void;
  acknowledge: (stepId: string, source: TimerSource) => void;
  adjust: (stepId: string, deltaSec: number) => void;
  extend: (stepId: string) => void;
  finishEarly: (stepId: string) => void;
  skip: (stepId: string) => void;
  undo: (stepId: string) => void;
  finish: () => CookingSession | null;
  abandon: () => CookingSession | null;
  // Launch or return to the app: timers that ended meanwhile ring at once.
  reconcile: (kind: 'launch' | 'foreground') => void;
  background: () => void;
  // The session's one wake-up: a timer ended or a reminder is due.
  tick: () => void;
  hideReminder: (stepId: string) => void;
  clear: () => void;
}

const VERSION = 1;

const INITIAL: PersistedCooking = {
  session: null,
  recipes: {},
  rang: [],
  remindersFired: {},
  maxConcurrentTimers: 0,
  lastSeenAt: null,
  freeCookingsUsed: 0,
  countedSessionId: null,
};

const migrate = (persisted: unknown, fromVersion: number): PersistedCooking => {
  if (fromVersion === VERSION && persisted && typeof persisted === 'object') {
    return { ...INITIAL, ...(persisted as Partial<PersistedCooking>) };
  }
  return INITIAL;
};

const newId = () =>
  Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');

export const findStep = (
  recipes: Record<string, Recipe>,
  session: CookingSession,
  stepId: string,
): StepRef | null => {
  const state = session.steps[stepId];
  if (!state) return null;
  const recipe = recipes[state.recipeId];
  const step = recipe?.steps.find(item => item.id === stepId);
  if (!recipe || !step) return null;
  const recipeIndex = session.recipes.findIndex(item => item.recipeId === recipe.id);
  return { step, recipe, recipeIndex };
};

const appState = (): 'foreground' | 'background' =>
  AppState.currentState === 'active' ? 'foreground' : 'background';

// F9 · notification copy: «Пора зняти: омлет»; with several dishes the dish follows the process.
export const notificationCopy = (ref: StepRef, session: CookingSession) => {
  const label = ref.step.timerLabel ?? ref.step.title;
  const title =
    session.recipes.length > 1
      ? i18n.t('cooking.notification.timerTitleDish', { label, dish: ref.recipe.title })
      : i18n.t('cooking.notification.timerTitle', { label });
  return {
    title,
    body: i18n.t('cooking.notification.timerBody', {
      recipe: ref.recipe.title,
      index: session.order.indexOf(ref.step.id) + 1,
      total: session.order.length,
    }),
  };
};

// F9 · a quick timer's notification (F10): «Пора зняти: яйця» · «Швидкий таймер».
export const quickNotificationCopy = (label: string) => ({
  title: i18n.t('cooking.notification.timerTitle', { label }),
  body: i18n.t('cooking.notification.quickTimerBody'),
});

// One clock formatter per language: building it is slow on Hermes for Android.
let clockFormat: { locale: string; format: Intl.DateTimeFormat } | null = null;
const clockTime = (at: number) => {
  const locale = i18n.language;
  if (clockFormat?.locale !== locale) {
    clockFormat = {
      locale,
      format: new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }),
    };
  }
  return clockFormat.format.format(new Date(at));
};

// F9 · «Постійне сповіщення Android»: «Ідуть 2 таймери» over one line per timer, «омлет — до
// 19:25» or «омлет — пора зняти»; with several dishes the dish follows the label.
export const ongoingCopy = (view: OngoingView): OngoingCopy | null => {
  if (!view.focusId) return null;
  const lines = view.timers.map(timer => {
    const label = timer.dish
      ? i18n.t('cooking.ongoing.labelDish', { label: timer.label, dish: timer.dish })
      : timer.label;
    return timer.isRinging
      ? i18n.t('cooking.ongoing.ringing', { label })
      : i18n.t('cooking.ongoing.running', { label, time: clockTime(timer.endsAt) });
  });
  const focus = view.timers.find(timer => timer.stepId === view.focusId);
  if (!focus) return null;
  return {
    title: i18n.t('cooking.ongoing.title', { count: view.timers.length }),
    body: lines.join('\n'),
    stepId: view.focusId,
    endsAt: focus.endsAt,
  };
};

let wakeUp: ReturnType<typeof setTimeout> | null = null;

export const useCookingSessionStore = create<CookingState>()(
  persist(
    (set, get) => {
      const settings = () => get().settings;

      const ref = (stepId: string) => {
        const { session, recipes } = get();
        return session ? findStep(recipes, session, stepId) : null;
      };

      const indexOf = (stepId: string) => get().session?.order.indexOf(stepId) ?? -1;

      // 5 · sound and vibration follow the timers ringing now, while the app is open and F2 or the
      // home screen is in front. In the background the notifications ring instead.
      const syncAlarm = (now: number) => {
        const { session, recipes, alarmSurface } = get();
        const isAudible = appState() === 'foreground' && alarmSurface !== 'other';
        const ringing = session && isAudible ? ringingTimers(session, now) : [];
        const prefs = settings();
        const groups = ringing
          .flatMap(stepId => {
            const spec = session ? timerSpec(session, recipes, stepId) : null;
            return spec ? [spec.process] : [];
          })
          .filter(group => prefs.timerSound && prefs.processSounds[group]);
        setAlarmQueue(groups, { repeat: prefs.repeatAlarm });
        if (ringing.length > 0 && prefs.vibration) startAlarmVibration(prefs.repeatAlarm);
        else stopAlarmVibration();
      };

      // The next moment something happens on its own: one wake-up for the whole session.
      const scheduleWakeUp = (now: number) => {
        if (wakeUp) clearTimeout(wakeUp);
        wakeUp = null;
        const { session, recipes, remindersFired } = get();
        if (!session || session.status !== 'active') return;
        const moments: number[] = [];
        runningTimers(session).forEach(stepId => {
          const state = session.steps[stepId];
          const item = findStep(recipes, session, stepId);
          if (!state?.endsAt || !state.startedAt) return;
          if (state.endsAt > now) moments.push(state.endsAt);
          const fired = remindersFired[stepId] ?? 0;
          const every = item?.step.reminders?.[0]?.everySec;
          if (every) {
            const due = state.startedAt + (fired + 1) * every * 1000;
            if (due < state.endsAt) moments.push(Math.max(due, now));
          }
        });
        if (moments.length === 0) return;
        const delay = Math.max(0, Math.min(...moments) - now);
        wakeUp = setTimeout(() => get().tick(), delay + 20);
      };

      // The copy of a timer's notification: a recipe step's or a quick timer's.
      const timerCopy = (stepId: string) => {
        const { session } = get();
        const quick = session?.quick?.[stepId];
        if (quick) return quickNotificationCopy(quick.label);
        const item = ref(stepId);
        return session && item ? notificationCopy(item, session) : null;
      };

      // 3 · the notification of one timer, after it changed. A cancelled quick timer has left
      // the session, so a missing step cancels too.
      const rescheduleTimer = (stepId: string) => {
        const state = get().session?.steps[stepId];
        if (state?.status === 'running' && state.endsAt) {
          const copy = timerCopy(stepId);
          if (copy && settings().timerNotifications) {
            scheduleTimerNotification(stepId, state.endsAt, copy);
          }
        } else {
          cancelTimerNotification(stepId);
          cancelReminderNotifications(stepId);
        }
      };

      // 3 · F9 · the Android ongoing notification follows every change (no-op elsewhere).
      const syncOngoing = (now: number) => {
        const { session, recipes } = get();
        const current =
          session?.status === 'active' && settings().timerNotifications
            ? ongoingCopy(ongoingView(session, recipes, now))
            : null;
        if (!session || !current) {
          hideOngoingTimers();
          return;
        }
        const nextAt = runningTimers(session)
          .map(stepId => session.steps[stepId]?.endsAt ?? 0)
          .filter(at => at > now)
          .sort((a, b) => a - b)[0];
        const next = nextAt ? ongoingCopy(ongoingView(session, recipes, nextAt)) : null;
        showOngoingTimers(current, next && nextAt ? { ...next, at: nextAt } : null);
      };

      // 4 · F9 · the iOS Live Activity follows every change (no-op elsewhere): the nearest timer,
      // or nothing once no timer runs.
      const syncLive = (now: number) => {
        const { session, recipes } = get();
        const view = session ? liveActivityView(session, recipes, now) : null;
        syncLiveActivity(view ? cookingActivityProps(view) : null, session?.id ?? null);
      };

      // Quick timers and a session with only timers do not use up a free cooking.
      const countFreeCooking = () => {
        const { session, countedSessionId, freeCookingsUsed } = get();
        if (!session || countedSessionId === session.id || isTimersOnly(session)) return;
        const counts = stepCounts(session);
        const hasTimer = session.timers.some(stepId => !isQuickTimer(session, stepId));
        if (hasTimer || counts.done * 2 >= counts.total) {
          set({ countedSessionId: session.id, freeCookingsUsed: freeCookingsUsed + 1 });
        }
      };

      // 1 + 2: the reducer, then the stored state. Returns false when nothing changed.
      const dispatch = (action: SessionAction, now: number): boolean => {
        const { session } = get();
        if (!session) return false;
        const next = reduce(session, action, now);
        if (next === session) return false;
        const running = runningTimers(next).length;
        set(state => ({
          session: next,
          maxConcurrentTimers: Math.max(state.maxConcurrentTimers, running),
          rang:
            action.type === 'extendTimer' ||
            action.type === 'cancelTimer' ||
            action.type === 'undoStep'
              ? state.rang.filter(id => id !== ('stepId' in action ? action.stepId : ''))
              : state.rang,
        }));
        countFreeCooking();
        return true;
      };

      // A session with only quick timers ends on its own once none of them runs or rings
      // (assumption in F-cooking.md, F10): no history entry, no F7, no event.
      const closeIdleTimersSession = (now: number) => {
        const { session } = get();
        if (!session || !isTimersOnly(session) || runningTimers(session).length > 0) return;
        if (!dispatch({ type: 'finish' }, now)) return;
        cancelAllCookingNotifications();
        stopAlarm();
        stopAlarmVibration();
        releaseScreen();
      };

      const afterChange = (now: number) => {
        closeIdleTimersSession(now);
        syncAlarm(now);
        scheduleWakeUp(now);
        syncOngoing(now);
        syncLive(now);
      };

      const haptic = (kind: 'light' | 'medium' | 'success') => {
        if (settings().vibration) feedback(kind);
      };

      const close = (status: 'finish' | 'abandon') => {
        const now = Date.now();
        const { session } = get();
        if (!session) return null;
        const timersRunning = runningTimers(session).length;
        if (!dispatch({ type: status }, now)) return null;
        const closed = get().session;
        if (!closed) return null;
        cancelAllCookingNotifications();
        syncLiveActivity(null, null);
        stopAlarm();
        stopAlarmVibration();
        releaseScreen();
        if (wakeUp) clearTimeout(wakeUp);
        const counts = stepCounts(closed);
        const recipeIds = closed.recipes.map(item => item.recipeId);
        const elapsedSec = Math.round((now - closed.startedAt) / 1000);
        if (status === 'finish') {
          track('cooking_finished', {
            recipe_ids: recipeIds,
            recipes_count: recipeIds.length,
            elapsed_sec: elapsedSec,
            steps_done: counts.done,
            steps_skipped: counts.skipped,
            timers_count: closed.timers.length,
            max_concurrent_timers: get().maxConcurrentTimers,
            overdue_total_sec: totalOverdueSec(closed),
          });
        } else {
          track('cooking_abandoned', {
            recipe_ids: recipeIds,
            recipes_count: recipeIds.length,
            steps_done: counts.done,
            steps_total: counts.total,
            elapsed_sec: elapsedSec,
            timers_running: timersRunning,
          });
        }
        return closed;
      };

      return {
        ...INITIAL,
        reminderHints: {},
        settings: DEFAULT_COOKING_SETTINGS,
        alarmSurface: 'other',

        setAlarmSurface: surface => {
          if (get().alarmSurface === surface) return;
          set({ alarmSurface: surface });
          if (get().session?.status === 'active') syncAlarm(Date.now());
        },

        setSettings: next => {
          set({ settings: next });
          configureSilentMode(next.soundInSilent);
          if (!get().session || get().session?.status !== 'active') return;
          if (next.keepAwake) keepScreenOn();
          else releaseScreen();
          syncAlarm(Date.now());
          syncOngoing(Date.now());
        },

        start: ({ recipes, doneStepIds, checkedItems, notificationsEnabled }) => {
          const now = Date.now();
          const list = recipes.map(item => item.recipe);
          const planned = plan(list);
          const stepRecipe = Object.fromEntries(
            list.flatMap(recipe => recipe.steps.map(step => [step.id, recipe.id])),
          );
          // F10 · quick timers running on their own join the new session's block.
          const previous = get().session;
          const session = adoptQuickTimers(
            createSession({
              id: newId(),
              recipes: recipes.map(item => ({ recipeId: item.recipe.id, servings: item.servings })),
              order: planned.order,
              stepRecipe,
              doneStepIds,
              now,
            }),
            previous,
          );
          set(state => ({
            session,
            recipes: Object.fromEntries(list.map(recipe => [recipe.id, recipe])),
            rang: state.rang.filter(stepId => isQuickTimer(session, stepId)),
            remindersFired: {},
            maxConcurrentTimers: runningTimers(session).length,
            lastSeenAt: now,
            reminderHints: {},
          }));
          if (settings().keepAwake) keepScreenOn();
          configureSilentMode(settings().soundInSilent);
          const timers = list.flatMap(recipe => recipe.steps).filter(step => step.durationSec);
          track('cooking_started', {
            recipe_ids: list.map(recipe => recipe.id),
            recipes_count: list.length,
            steps_count: planned.order.length,
            timers_count: timers.length,
            target_mode: 'asap',
            checked_items: checkedItems,
            prep_steps_done: doneStepIds.length,
            notifications_enabled: notificationsEnabled,
          });
          // Adopted quick timers keep ringing, waking up and showing in the ongoing notification.
          if (session.timers.length > 0) afterChange(now);
          return session.id;
        },

        startQuickTimer: ({ process, label, durationSec }) => {
          const now = Date.now();
          const current = get().session;
          const isCooking = current?.status === 'active';
          if (!isCooking) {
            set({
              session: createTimersSession({ id: newId(), now }),
              recipes: {},
              rang: [],
              remindersFired: {},
              maxConcurrentTimers: 0,
              lastSeenAt: now,
              reminderHints: {},
            });
            configureSilentMode(settings().soundInSilent);
          }
          const stepId = `quick-${newId()}`;
          const timer = { process, label };
          if (!dispatch({ type: 'startQuickTimer', stepId, durationSec, timer }, now)) {
            return get().session?.id ?? '';
          }
          const state = get().session?.steps[stepId];
          if (state?.endsAt && settings().timerNotifications) {
            scheduleTimerNotification(stepId, state.endsAt, quickNotificationCopy(label));
          }
          haptic('medium');
          // The block shows the timer first; the alarm, the ongoing notification and the Live
          // Activity (slow native calls on the first start) follow right after the render.
          setTimeout(() => afterChange(Date.now()), 0);
          track('quick_timer_started', {
            process,
            duration_sec: durationSec,
            during_cooking: Boolean(current && isCooking && !isTimersOnly(current)),
          });
          return get().session?.id ?? '';
        },

        startTimer: stepId => {
          const now = Date.now();
          const item = ref(stepId);
          const duration = item?.step.durationSec;
          if (!item || !duration) return;
          if (!dispatch({ type: 'startStep', stepId, durationSec: duration }, now)) return;
          const { session } = get();
          const state = session?.steps[stepId];
          if (session && state?.endsAt && settings().timerNotifications) {
            scheduleTimerNotification(stepId, state.endsAt, notificationCopy(item, session));
            if (item.step.reminders?.length) {
              scheduleReminderNotifications(
                stepId,
                now,
                state.endsAt,
                item.step.reminders,
                item.step.timerLabel ?? item.step.title,
              );
            }
          }
          haptic('medium');
          afterChange(now);
          track('timer_started', {
            step_id: stepId,
            step_index: indexOf(stepId),
            duration_sec: duration,
            process: item.step.process,
            concurrent_timers: session ? runningTimers(session).length : 1,
          });
        },

        completeStep: (stepId, timeOnStepSec) => {
          const now = Date.now();
          if (!dispatch({ type: 'completeStep', stepId }, now)) return;
          haptic('light');
          afterChange(now);
          track('cooking_step_completed', {
            step_id: stepId,
            step_index: indexOf(stepId),
            time_on_step_sec: timeOnStepSec,
          });
        },

        acknowledge: (stepId, source) => {
          const now = Date.now();
          const before = get().session?.steps[stepId];
          const overdue = before ? overdueSec(before, now) : 0;
          if (!dispatch({ type: 'acknowledgeTimer', stepId }, now)) return;
          cancelTimerNotification(stepId);
          cancelReminderNotifications(stepId);
          haptic('success');
          afterChange(now);
          track('timer_acknowledged', { step_id: stepId, overdue_sec: overdue, source });
        },

        adjust: (stepId, deltaSec) => {
          const now = Date.now();
          if (!dispatch({ type: 'adjustTimer', stepId, deltaSec }, now)) return;
          rescheduleTimer(stepId);
          haptic('light');
          afterChange(now);
          const state = get().session?.steps[stepId];
          track('timer_adjusted', {
            step_id: stepId,
            delta_sec: deltaSec,
            remaining_sec: state ? remainingSec(state, now) : 0,
          });
        },

        extend: stepId => {
          const now = Date.now();
          const before = get().session?.steps[stepId];
          const overdue = before ? overdueSec(before, now) : 0;
          if (!dispatch({ type: 'extendTimer', stepId, addSec: ADJUST_STEP_SEC }, now)) return;
          rescheduleTimer(stepId);
          afterChange(now);
          track('timer_extended', {
            step_id: stepId,
            add_sec: ADJUST_STEP_SEC,
            overdue_sec: overdue,
          });
        },

        finishEarly: stepId => {
          const now = Date.now();
          const before = get().session?.steps[stepId];
          const left = before ? remainingSec(before, now) : 0;
          if (!dispatch({ type: 'finishEarly', stepId }, now)) return;
          rescheduleTimer(stepId);
          haptic('success');
          afterChange(now);
          track('timer_finished_early', { step_id: stepId, remaining_sec: left });
        },

        skip: stepId => {
          const now = Date.now();
          if (!dispatch({ type: 'skipStep', stepId }, now)) return;
          afterChange(now);
          track('cooking_step_skipped', { step_id: stepId, step_index: indexOf(stepId) });
        },

        undo: stepId => {
          const now = Date.now();
          if (!dispatch({ type: 'undoStep', stepId }, now)) return;
          rescheduleTimer(stepId);
          afterChange(now);
          track('cooking_step_undone', { step_id: stepId, step_index: indexOf(stepId) });
        },

        finish: () => close('finish'),
        abandon: () => close('abandon'),

        reconcile: kind => {
          const now = Date.now();
          const { session, lastSeenAt } = get();
          if (!session || session.status !== 'active') return;
          const awaySec =
            lastSeenAt === null ? 0 : Math.max(0, Math.round((now - lastSeenAt) / 1000));
          const ringing = ringingTimers(session, now);
          if (kind === 'launch') {
            if (settings().keepAwake) keepScreenOn();
            configureSilentMode(settings().soundInSilent);
            track('cooking_session_restored', {
              away_sec: awaySec,
              timers_overdue: ringing.length,
            });
          } else {
            const rangWhileAway = ringing.filter(stepId => {
              const endsAt = session.steps[stepId]?.endsAt ?? 0;
              return lastSeenAt === null || endsAt > lastSeenAt;
            });
            track('cooking_foregrounded', {
              away_sec: awaySec,
              timers_rang_while_away: rangWhileAway.length,
            });
          }
          // Timers that rang while away count as rung; the alarm takes over in the app.
          set(state => ({ rang: [...new Set([...state.rang, ...ringing])], lastSeenAt: now }));
          afterChange(now);
        },

        background: () => {
          const now = Date.now();
          const { session } = get();
          if (!session || session.status !== 'active') return;
          set({ lastSeenAt: now });
          stopAlarm();
          stopAlarmVibration();
          syncOngoing(now);
          track('cooking_backgrounded', { timers_running: runningTimers(session).length });
        },

        tick: () => {
          const now = Date.now();
          const { session, recipes, rang, remindersFired } = get();
          if (!session || session.status !== 'active') return;
          const ringing = ringingTimers(session, now);
          const fresh = ringing.filter(stepId => !rang.includes(stepId));
          fresh.forEach(stepId =>
            track('timer_rang', {
              step_id: stepId,
              app_state: appState(),
              concurrent_ringing: ringing.length,
            }),
          );

          // Reminders due now (F2 · «Нагадування посеред процесу»).
          const fired = { ...remindersFired };
          const hints = { ...get().reminderHints };
          runningTimers(session)
            .filter(stepId => !ringing.includes(stepId))
            .forEach(stepId => {
              const state = session.steps[stepId];
              const reminder = findStep(recipes, session, stepId)?.step.reminders?.[0];
              if (!state?.startedAt || !reminder) return;
              const count = fired[stepId] ?? 0;
              const due = state.startedAt + (count + 1) * reminder.everySec * 1000;
              if (due > now) return;
              fired[stepId] = Math.floor((now - state.startedAt) / (reminder.everySec * 1000));
              hints[stepId] = { text: reminder.text, until: now + REMINDER_HINT_MS };
              if (appState() === 'foreground') {
                const prefs = settings();
                if (prefs.timerSound) playOnce('reminder');
                if (prefs.vibration) reminderVibration();
              }
              track('timer_reminder_fired', { step_id: stepId, app_state: appState() });
            });

          set({ rang: [...rang, ...fresh], remindersFired: fired, reminderHints: hints });
          afterChange(now);
        },

        hideReminder: stepId =>
          set(state => {
            const { [stepId]: _hidden, ...rest } = state.reminderHints;
            return { reminderHints: rest };
          }),

        clear: () => {
          if (wakeUp) clearTimeout(wakeUp);
          set({ ...INITIAL, freeCookingsUsed: get().freeCookingsUsed, reminderHints: {} });
          hideOngoingTimers();
          syncLiveActivity(null, null);
          releaseScreen();
          stopAlarm();
          stopAlarmVibration();
        },
      };
    },
    persistOptions<CookingState, PersistedCooking>({
      name: 'cookingSession',
      version: VERSION,
      migrate,
      partialize: ({
        session,
        recipes,
        rang,
        remindersFired,
        maxConcurrentTimers,
        lastSeenAt,
        freeCookingsUsed,
        countedSessionId,
      }) => ({
        session,
        recipes,
        rang,
        remindersFired,
        maxConcurrentTimers,
        lastSeenAt,
        freeCookingsUsed,
        countedSessionId,
      }),
    }),
  ),
);

// Whether a session is still going (the mini panel, B1 «Продовжити», launch into F2).
export const selectActiveSession = (state: CookingState): CookingSession | null =>
  state.session?.status === 'active' ? state.session : null;

// A session that cooks at least one dish: D1 and F1 ask before starting another recipe. A session
// with only quick timers does not count: its timers join the new session (F10).
export const selectActiveCooking = (state: CookingState): CookingSession | null => {
  const session = selectActiveSession(state);
  return session && !isTimersOnly(session) ? session : null;
};

export const isSessionComplete = (session: CookingSession): boolean => isComplete(session);

// «Завершити й почати це» on the conflict sheet (D1, F1): ends the running session as F6 does,
// and a session with every step done goes to the history (H3).
export const endActiveSession = (): CookingSession | null => {
  const { abandon, recipes } = useCookingSessionStore.getState();
  const closed = abandon();
  if (closed && isComplete(closed)) {
    recordCooking(sessionRecord(closed, recipes), Date.now());
  }
  return closed;
};
