import { MIN_TIMER_SEC, TIMER_COLUMNS } from './constants';
import { isRinging } from './timers';
import type { CookingSession, SessionAction, SessionRecipe, StepState } from './types';

// The session state machine: `reduce(session, action, now) -> session`, pure. An action that
// does not apply to the step's current status returns the same session object, so callers can
// tell nothing changed (`next === session`).

interface CreateSessionInput {
  id: string;
  recipes: SessionRecipe[];
  // Plan order from the planner.
  order: string[];
  // Which dish each step belongs to.
  stepRecipe: Record<string, string>;
  // F1 · «Підготовчий крок»: steps ticked on the prep screen start as `done`.
  doneStepIds?: string[];
  targetFinishAt?: number;
  now: number;
}

export const createSession = ({
  id,
  recipes,
  order,
  stepRecipe,
  doneStepIds = [],
  targetFinishAt,
  now,
}: CreateSessionInput): CookingSession => ({
  id,
  recipes,
  startedAt: now,
  targetFinishAt,
  order,
  steps: Object.fromEntries(
    order.map(stepId => {
      const isDone = doneStepIds.includes(stepId);
      const state: StepState = {
        recipeId: stepRecipe[stepId] ?? '',
        status: isDone ? 'done' : 'todo',
        ...(isDone ? { completedAt: now } : {}),
      };
      return [stepId, state];
    }),
  ),
  timers: [],
  status: 'active',
});

const withStep = (
  session: CookingSession,
  stepId: string,
  state: StepState,
  timers = session.timers,
): CookingSession => ({ ...session, steps: { ...session.steps, [stepId]: state }, timers });

const withoutQuickTimer = (session: CookingSession, stepId: string): CookingSession => {
  const { [stepId]: _step, ...steps } = session.steps;
  const { [stepId]: _timer, ...quick } = session.quick ?? {};
  return { ...session, steps, quick, timers: session.timers.filter(id => id !== stepId) };
};

// A cleared step keeps only who it belongs to.
const cleared = (state: StepState): StepState => ({ recipeId: state.recipeId, status: 'todo' });

// F2 · «Таймер у стані готово»: a done timer stays in the block until a new timer needs its
// place. When the last row is full, the oldest done timer leaves before the new one joins.
const addTimer = (session: CookingSession, stepId: string): string[] => {
  const timers = session.timers.filter(id => id !== stepId);
  const isRowFull = timers.length > 0 && timers.length % TIMER_COLUMNS === 0;
  const oldestDone = timers.find(id => session.steps[id]?.status === 'done');
  const kept = isRowFull && oldestDone ? timers.filter(id => id !== oldestDone) : timers;
  return [...kept, stepId];
};

export const reduce = (
  session: CookingSession,
  action: SessionAction,
  now: number,
): CookingSession => {
  if (session.status !== 'active') return session;

  if (action.type === 'finish' || action.type === 'abandon') {
    return {
      ...session,
      status: action.type === 'finish' ? 'finished' : 'abandoned',
      endedAt: now,
    };
  }

  // F10 · «Запустити»: the quick timer joins the block like a step's timer, running at once.
  if (action.type === 'startQuickTimer') {
    if (session.steps[action.stepId] || action.durationSec <= 0) return session;
    return {
      ...withStep(
        session,
        action.stepId,
        {
          recipeId: '',
          status: 'running',
          startedAt: now,
          endsAt: now + action.durationSec * 1000,
        },
        addTimer(session, action.stepId),
      ),
      quick: { ...session.quick, [action.stepId]: action.timer },
    };
  }

  const state = session.steps[action.stepId];
  if (!state) return session;
  const ringing = isRinging(state, now);

  switch (action.type) {
    case 'startStep': {
      if (state.status !== 'todo' || action.durationSec <= 0) return session;
      return withStep(
        session,
        action.stepId,
        { ...state, status: 'running', startedAt: now, endsAt: now + action.durationSec * 1000 },
        addTimer(session, action.stepId),
      );
    }
    case 'completeStep': {
      if (state.status !== 'todo') return session;
      return withStep(session, action.stepId, { ...state, status: 'done', completedAt: now });
    }
    case 'acknowledgeTimer': {
      if (!ringing) return session;
      return withStep(session, action.stepId, {
        ...state,
        status: 'done',
        acknowledgedAt: now,
        completedAt: now,
      });
    }
    case 'adjustTimer': {
      if (state.status !== 'running' || ringing || state.endsAt === undefined) return session;
      const endsAt = state.endsAt + action.deltaSec * 1000;
      // F3 · «−1 хв» is off when less than 70 s are left: never below the 10 s floor.
      if (endsAt - now < MIN_TIMER_SEC * 1000) return session;
      return withStep(session, action.stepId, { ...state, endsAt });
    }
    case 'extendTimer': {
      if (state.status !== 'running' || state.endsAt === undefined) return session;
      // F3 · «Ще хвилину» on a ringing timer: a minute from now. A timer still running (an
      // early «+1 хв» from a notification) moves its end instead.
      const base = ringing ? now : state.endsAt;
      return withStep(session, action.stepId, { ...state, endsAt: base + action.addSec * 1000 });
    }
    case 'finishEarly': {
      if (state.status !== 'running') return session;
      return withStep(session, action.stepId, { ...state, status: 'done', completedAt: now });
    }
    case 'cancelTimer': {
      if (state.status !== 'running') return session;
      // A quick timer has no step to go back to: it leaves the session.
      if (session.quick?.[action.stepId]) return withoutQuickTimer(session, action.stepId);
      return withStep(
        session,
        action.stepId,
        cleared(state),
        session.timers.filter(id => id !== action.stepId),
      );
    }
    case 'skipStep': {
      if (state.status !== 'todo') return session;
      return withStep(session, action.stepId, { ...state, status: 'skipped', completedAt: now });
    }
    case 'undoStep': {
      if (state.status !== 'done' && state.status !== 'skipped') return session;
      return withStep(
        session,
        action.stepId,
        cleared(state),
        session.timers.filter(id => id !== action.stepId),
      );
    }
  }
};
