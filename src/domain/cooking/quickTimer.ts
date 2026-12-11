import type { ProcessType } from '~/domain/recipe/types';

import { MIN_TIMER_SEC } from './constants';
import type { CookingSession } from './types';

// F10 · Швидкий таймер (docs/06-interactions/F-cooking.md): a timer without a recipe, in the
// cooking session's timers block, or in a session of its own that has only timers.

// «варю / смажу / запікаю / інше», in this order; «інше» by default. No «настоюю»: it was rare,
// and without it the chips fit one line (decided 08.12.2026).
export const QUICK_TIMER_PROCESSES = [
  'boil',
  'fry',
  'bake',
  'other',
] as const satisfies readonly ProcessType[];
export type QuickTimerProcess = (typeof QUICK_TIMER_PROCESSES)[number];
export const QUICK_TIMER_DEFAULT_PROCESS: QuickTimerProcess = 'other';

// F10 «Чип часу (5 / 10 / 30 хв, 1 / 2 год)» (decision 11.12.2026).
export const QUICK_TIMER_PRESETS_SEC = [300, 600, 1800, 3600, 7200] as const;
// F2 «+» · step timer sheet keeps its own chips: «Чип часу (1 / 3 / 5 / 10 / 15 хв)».
export const STEP_TIMER_PRESETS_SEC = [60, 180, 300, 600, 900] as const;

// «Довільний час від 10 с до 3 год».
export const QUICK_TIMER_MIN_SEC = MIN_TIMER_SEC;
export const QUICK_TIMER_MAX_SEC = 3 * 60 * 60;

// The minutes and seconds wheels (F10): every minute from 0 to 3 h, seconds by five.
export const QUICK_TIMER_SECONDS_STEP = 5;

const SECONDS_IN_MINUTE = 60;
const MAX_MINUTES = QUICK_TIMER_MAX_SEC / SECONDS_IN_MINUTE;
const MAX_SECONDS = SECONDS_IN_MINUTE - QUICK_TIMER_SECONDS_STEP;

export const QUICK_TIMER_MINUTES: readonly number[] = Array.from(
  { length: MAX_MINUTES + 1 },
  (_, minutes) => minutes,
);
export const QUICK_TIMER_SECONDS: readonly number[] = Array.from(
  { length: MAX_SECONDS / QUICK_TIMER_SECONDS_STEP + 1 },
  (_, index) => index * QUICK_TIMER_SECONDS_STEP,
);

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

// One wheel turned to a value; the other keeps its own. Never past 0 or 3 h, so 180 min with
// seconds is 3 h flat.
export const setDurationPart = (totalSec: number, unit: 'min' | 'sec', value: number): number => {
  const { minutes, seconds } = splitDuration(totalSec);
  const next =
    unit === 'min'
      ? { minutes: Math.min(MAX_MINUTES, Math.max(0, value)), seconds }
      : { minutes, seconds: Math.min(MAX_SECONDS, Math.max(0, value)) };
  return Math.min(QUICK_TIMER_MAX_SEC, joinDuration(next));
};

// «Запустити · Неактивна при нульовому часі»; the shortest timer is 10 s.
export const canStartQuickTimer = (durationSec: number): boolean =>
  durationSec >= QUICK_TIMER_MIN_SEC && durationSec <= QUICK_TIMER_MAX_SEC;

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
