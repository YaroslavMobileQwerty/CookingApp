import { isRinging, remainingSec, stepStatus } from './timers';
import type { CookingSession, StepStatus } from './types';

// Read-only views of a session at a moment. Every selector receives `now`.

export const statusOf = (session: CookingSession, stepId: string, now: number): StepStatus => {
  const state = session.steps[stepId];
  return state ? stepStatus(state, now) : 'todo';
};

export const stepIndex = (session: CookingSession, stepId: string): number =>
  session.order.indexOf(stepId);

// F2 · «Next» is the next step in plan order whose status is `todo`, looking forward from the
// current one first and then from the top; `null` means the «Смачного!» page.
export const nextTodoStep = (session: CookingSession, fromStepId?: string): string | null => {
  const from = fromStepId === undefined ? -1 : stepIndex(session, fromStepId);
  const isTodo = (stepId: string) => session.steps[stepId]?.status === 'todo';
  const after = session.order.slice(from + 1).find(isTodo);
  if (after) return after;
  return session.order.slice(0, Math.max(0, from + 1)).find(isTodo) ?? null;
};

export const runningTimers = (session: CookingSession): string[] =>
  session.timers.filter(stepId => session.steps[stepId]?.status === 'running');

export const ringingTimers = (session: CookingSession, now: number): string[] =>
  session.timers.filter(stepId => {
    const state = session.steps[stepId];
    return state !== undefined && isRinging(state, now);
  });

// Timers still counting down (running but not ringing).
export const countingTimers = (session: CookingSession, now: number): string[] =>
  runningTimers(session).filter(stepId => statusOf(session, stepId, now) === 'running');

// F2 · «Кнопка дії кроку, що залежить від таймера, який ще йде»: the timers this step waits for.
export const blockingTimers = (session: CookingSession, dependsOn: readonly string[]): string[] =>
  dependsOn.filter(dep => session.steps[dep]?.status === 'running');

export interface StepCounts {
  total: number;
  done: number;
  skipped: number;
  todo: number;
  running: number;
}

export const stepCounts = (session: CookingSession): StepCounts => {
  const states = session.order.map(stepId => session.steps[stepId]?.status ?? 'todo');
  return {
    total: states.length,
    done: states.filter(status => status === 'done').length,
    skipped: states.filter(status => status === 'skipped').length,
    todo: states.filter(status => status === 'todo').length,
    running: states.filter(status => status === 'running').length,
  };
};

// Every step done or skipped, no timer left.
export const isComplete = (session: CookingSession): boolean => {
  const counts = stepCounts(session);
  return counts.todo === 0 && counts.running === 0;
};

// The timer closest to its end, for the mini panel (F8): ringing first, then the least left.
export const nearestTimer = (session: CookingSession, now: number): string | null => {
  const ringing = ringingTimers(session, now);
  if (ringing.length > 0) return ringing[0] ?? null;
  const counting = countingTimers(session, now);
  return (
    [...counting].sort(
      (a, b) =>
        remainingSec(session.steps[a] ?? { recipeId: '', status: 'todo' }, now) -
        remainingSec(session.steps[b] ?? { recipeId: '', status: 'todo' }, now),
    )[0] ?? null
  );
};

export const totalOverdueSec = (session: CookingSession): number =>
  Object.values(session.steps).reduce((sum, state) => {
    if (state.acknowledgedAt === undefined || state.endsAt === undefined) return sum;
    return sum + Math.max(0, Math.floor((state.acknowledgedAt - state.endsAt) / 1000));
  }, 0);
