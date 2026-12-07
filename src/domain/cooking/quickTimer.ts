import type { ProcessType } from '~/domain/recipe/types';

import { MIN_TIMER_SEC } from './constants';
import type { CookingSession } from './types';

// F10 · Швидкий таймер (docs/06-interactions/F-cooking.md): a timer without a recipe, in the
// cooking session's timers block, or in a session of its own that has only timers.

// «варю / смажу / запікаю / настоюю / інше», in this order; «інше» by default.
export const QUICK_TIMER_PROCESSES = [
  'boil',
  'fry',
  'bake',
  'rest',
  'other',
] as const satisfies readonly ProcessType[];
export type QuickTimerProcess = (typeof QUICK_TIMER_PROCESSES)[number];
export const QUICK_TIMER_DEFAULT_PROCESS: QuickTimerProcess = 'other';

// «Чип часу (1 / 3 / 5 / 10 / 15 хв)».
export const QUICK_TIMER_PRESETS_SEC = [60, 180, 300, 600, 900] as const;

// «Довільний час від 10 с до 3 год».
export const QUICK_TIMER_MIN_SEC = MIN_TIMER_SEC;
export const QUICK_TIMER_MAX_SEC = 3 * 60 * 60;

// «Поле назви · До 14 символів».
export const QUICK_TIMER_NAME_MAX_LENGTH = 14;

// The minutes and seconds controls step by one minute and by this many seconds. Unconfirmed:
// the docs show wheels and give no step.
export const QUICK_TIMER_SECONDS_STEP = 5;

const SECONDS_IN_MINUTE = 60;
const MAX_MINUTES = QUICK_TIMER_MAX_SEC / SECONDS_IN_MINUTE;
const MAX_SECONDS = SECONDS_IN_MINUTE - QUICK_TIMER_SECONDS_STEP;

export interface QuickDuration {
  minutes: number;
  seconds: number;
}

export const splitDuration = (totalSec: number): QuickDuration => ({
  minutes: Math.floor(totalSec / SECONDS_IN_MINUTE),
  seconds: totalSec % SECONDS_IN_MINUTE,
});

export const joinDuration = ({ minutes, seconds }: QuickDuration): number =>
  minutes * SECONDS_IN_MINUTE + seconds;

// One step of the minutes or the seconds control, never past 0 or 3 h. The seconds do not carry
// into the minutes.
export const stepDuration = (totalSec: number, unit: 'min' | 'sec', direction: 1 | -1): number => {
  const { minutes, seconds } = splitDuration(totalSec);
  const next =
    unit === 'min'
      ? { minutes: Math.min(MAX_MINUTES, Math.max(0, minutes + direction)), seconds }
      : {
          minutes,
          seconds: Math.min(
            MAX_SECONDS,
            Math.max(0, seconds + direction * QUICK_TIMER_SECONDS_STEP),
          ),
        };
  return Math.min(QUICK_TIMER_MAX_SEC, joinDuration(next));
};

export const canStepDuration = (totalSec: number, unit: 'min' | 'sec', direction: 1 | -1) =>
  stepDuration(totalSec, unit, direction) !== totalSec;

// «Запустити · Неактивна при нульовому часі»; the shortest timer is 10 s.
export const canStartQuickTimer = (durationSec: number): boolean =>
  durationSec >= QUICK_TIMER_MIN_SEC && durationSec <= QUICK_TIMER_MAX_SEC;

// «Порожнє — назва процесу».
export const quickTimerLabel = (name: string, processLabel: string): string =>
  name.trim().slice(0, QUICK_TIMER_NAME_MAX_LENGTH) || processLabel;

export const isQuickTimer = (session: CookingSession, stepId: string): boolean =>
  session.quick?.[stepId] !== undefined;

// «Якщо ні — створюється сесія лише з таймерами» (assumption in F-cooking.md).
export const isTimersOnly = (session: CookingSession): boolean => session.recipes.length === 0;

export const createTimersSession = ({ id, now }: { id: string; now: number }): CookingSession => ({
  id,
  recipes: [],
  startedAt: now,
  order: [],
  steps: {},
  timers: [],
  quick: {},
  status: 'active',
});

// A recipe session started while a timers-only one runs takes its quick timers along, so they
// keep running in the new session's block (F10 «може йти паралельно з сесією готування»).
export const adoptQuickTimers = (
  session: CookingSession,
  from: CookingSession | null,
): CookingSession => {
  if (!from || from.status !== 'active' || !isTimersOnly(from)) return session;
  const quick = from.quick ?? {};
  const ids = from.timers.filter(id => quick[id] !== undefined && from.steps[id] !== undefined);
  if (ids.length === 0) return session;
  return {
    ...session,
    steps: {
      ...session.steps,
      ...Object.fromEntries(ids.flatMap(id => (from.steps[id] ? [[id, from.steps[id]]] : []))),
    },
    quick: {
      ...session.quick,
      ...Object.fromEntries(ids.flatMap(id => (quick[id] ? [[id, quick[id]]] : []))),
    },
    timers: [...ids, ...session.timers.filter(id => !ids.includes(id))],
  };
};
