import type { Recipe, Step } from '~/domain/recipe/types';
import { scaleIngredients } from '~/domain/recipe/scale';

import { plan, replanRemainingSec } from './planner';
import { processGroup, type ProcessGroup } from './process';
import { overdueSec, progress, remainingSec, stepStatus } from './timers';
import type { CookingSession, StepStatus } from './types';

// What the cooking screens show, derived from the session, its recipe copies and `now`. Pure:
// the screens and widgets format it.

// F-cooking.md · «Чорнило страви»: the first dish is blue, the second purple, the third walnut.
export const DISH_INKS = ['first', 'second', 'third'] as const;
export type DishInkName = (typeof DISH_INKS)[number];

export const dishInk = (index: number): DishInkName => DISH_INKS[index] ?? 'first';

export interface StepView {
  step: Step;
  recipe: Recipe;
  index: number;
  status: StepStatus;
  ink: DishInkName;
  dishIndex: number;
  trackLabel: string | undefined;
  // This step's ingredients, scaled to the dish's servings.
  ingredients: Recipe['ingredients'];
}

export const stepViews = (
  session: CookingSession,
  recipes: Record<string, Recipe>,
  now: number,
): StepView[] => {
  const scaled = Object.fromEntries(
    session.recipes.map(item => {
      const recipe = recipes[item.recipeId];
      return [item.recipeId, recipe ? scaleIngredients(recipe, item.servings) : []];
    }),
  );
  return session.order.flatMap((stepId, index) => {
    const state = session.steps[stepId];
    const recipe = state ? recipes[state.recipeId] : undefined;
    const step = recipe?.steps.find(item => item.id === stepId);
    if (!state || !recipe || !step) return [];
    const dishIndex = session.recipes.findIndex(item => item.recipeId === recipe.id);
    const ingredients = (scaled[recipe.id] ?? []).filter(item =>
      step.ingredientIds.includes(item.id),
    );
    return [
      {
        step,
        recipe,
        index,
        status: stepStatus(state, now),
        ink: dishInk(dishIndex),
        dishIndex,
        trackLabel: recipe.tracks.find(track => track.id === step.trackId)?.label,
        ingredients,
      },
    ];
  });
};

// F10 · a quick timer in a session of several dishes belongs to none of them: graphite
// (`colors.recipe.none`, assumption in F-cooking.md). With one dish or none it is blue.
export type TimerInkName = DishInkName | 'none';

export const quickTimerInk = (session: CookingSession): TimerInkName =>
  session.recipes.length > 1 ? 'none' : dishInk(0);

// What a timer shows, whether it is a recipe step's or a quick one: label, call, ink, process.
export interface TimerSpec {
  label: string;
  call: string | undefined;
  ink: TimerInkName;
  process: ProcessGroup;
  // The dish the timer belongs to; none for a quick timer.
  recipe: Recipe | undefined;
}

export const timerSpec = (
  session: CookingSession,
  recipes: Record<string, Recipe>,
  stepId: string,
): TimerSpec | null => {
  const quick = session.quick?.[stepId];
  if (quick) {
    return {
      label: quick.label,
      call: undefined,
      ink: quickTimerInk(session),
      process: processGroup(quick.process),
      recipe: undefined,
    };
  }
  const state = session.steps[stepId];
  const recipe = state ? recipes[state.recipeId] : undefined;
  const step = recipe?.steps.find(item => item.id === stepId);
  if (!recipe || !step) return null;
  return {
    label: step.timerLabel ?? step.title,
    call: step.ringLabel,
    ink: dishInk(session.recipes.findIndex(item => item.recipeId === recipe.id)),
    process: processGroup(step.process),
    recipe,
  };
};

export interface TimerView {
  stepId: string;
  label: string;
  call: string;
  ink: TimerInkName;
  process: ProcessGroup;
  status: 'running' | 'ringing' | 'done';
  remainingSec: number;
  overdueSec: number;
  progress: number;
  hint?: string;
}

export const timerViews = (
  session: CookingSession,
  recipes: Record<string, Recipe>,
  now: number,
  options: { defaultCall: string; hints?: Record<string, { text: string; until: number }> },
): TimerView[] =>
  session.timers.flatMap(stepId => {
    const state = session.steps[stepId];
    const spec = timerSpec(session, recipes, stepId);
    if (!state || !spec) return [];
    const status = stepStatus(state, now);
    if (status !== 'running' && status !== 'ringing' && status !== 'done') return [];
    const hint = options.hints?.[stepId];
    return [
      {
        stepId,
        label: spec.label,
        call: spec.call ?? options.defaultCall,
        ink: spec.ink,
        process: spec.process,
        status,
        remainingSec: remainingSec(state, now),
        overdueSec: overdueSec(state, now),
        progress: progress(state, now),
        hint: hint && hint.until > now ? hint.text : undefined,
      },
    ];
  });

export interface OngoingTimer {
  stepId: string;
  label: string;
  // The dish's title when the session has several dishes (F9: «картопля · Печеня»).
  dish: string | undefined;
  endsAt: number;
  isRinging: boolean;
}

export interface OngoingView {
  // The timers that run or ring, in start order.
  timers: OngoingTimer[];
  // The timer the notification's «Готово» and «+1 хв» act on: the one ringing longest, else the
  // one that ends soonest.
  focusId: string | null;
}

// F9 · «Постійне сповіщення Android»: what it lists at `now`.
export const ongoingView = (
  session: CookingSession,
  recipes: Record<string, Recipe>,
  now: number,
): OngoingView => {
  const isMultiDish = session.recipes.length > 1;
  const timers = session.timers.flatMap(stepId => {
    const state = session.steps[stepId];
    const spec = timerSpec(session, recipes, stepId);
    if (!state || !spec || state.status !== 'running' || state.endsAt === undefined) return [];
    return [
      {
        stepId,
        label: spec.label,
        dish: isMultiDish ? spec.recipe?.title : undefined,
        endsAt: state.endsAt,
        isRinging: stepStatus(state, now) === 'ringing',
      },
    ];
  });
  const focus = [...timers].sort((a, b) => a.endsAt - b.endsAt)[0];
  return { timers, focusId: focus?.stepId ?? null };
};

export interface LiveActivityTimer {
  stepId: string;
  label: string;
  // The dish's title; none for a quick timer.
  dish: string | undefined;
  ink: TimerInkName;
  process: ProcessGroup;
  startedAt: number;
  endsAt: number;
  isRinging: boolean;
}

export interface LiveActivityView {
  // Every timer that runs or rings, in the order they end: the one ringing longest first, then
  // the one that ends soonest.
  timers: LiveActivityTimer[];
  // The step the cook is on, the first one not done yet: its dish and its place in the session
  // («Омлет зі шпинатом · крок 4 з 6»). None once every step is done or with quick timers only.
  step: { dish: string; index: number; total: number } | null;
}

// F9 · «Live Activity iOS»: the timers of the session, as the timers block shows them. Null
// while no timer runs: the activity goes away.
export const liveActivityView = (
  session: CookingSession,
  recipes: Record<string, Recipe>,
  now: number,
): LiveActivityView | null => {
  if (session.status !== 'active') return null;
  const timers = ongoingView(session, recipes, now)
    .timers.flatMap(timer => {
      const state = session.steps[timer.stepId];
      const spec = timerSpec(session, recipes, timer.stepId);
      if (!state || !spec) return [];
      return [
        {
          stepId: timer.stepId,
          label: spec.label,
          dish: spec.recipe?.title,
          ink: spec.ink,
          process: spec.process,
          startedAt: state.startedAt ?? now,
          endsAt: timer.endsAt,
          isRinging: timer.isRinging,
        },
      ];
    })
    .sort((a, b) => a.endsAt - b.endsAt);
  if (timers.length === 0) return null;
  const current = session.order.findIndex(stepId => {
    const state = session.steps[stepId];
    return state !== undefined && stepStatus(state, now) === 'todo';
  });
  const currentState = session.steps[session.order[current] ?? ''];
  const dish = currentState ? recipes[currentState.recipeId]?.title : undefined;
  return {
    timers,
    step: dish === undefined ? null : { dish, index: current + 1, total: session.order.length },
  };
};

// F5 · «Буде готово о 19:25»: the planner replays what is left — finished steps drop out,
// running timers count down from now.
export const forecastFinishAt = (
  session: CookingSession,
  recipes: Record<string, Recipe>,
  now: number,
): number => {
  const list = session.recipes.flatMap(item => recipes[item.recipeId] ?? []);
  const finished = new Set(
    Object.entries(session.steps)
      .filter(([, state]) => state.status === 'done' || state.status === 'skipped')
      .map(([stepId]) => stepId),
  );
  const running = new Map(
    Object.entries(session.steps)
      .filter(([, state]) => state.status === 'running')
      .map(([stepId, state]) => [stepId, remainingSec(state, now)] as const),
  );
  return now + replanRemainingSec(list, { finished, running }) * 1000;
};

export interface TimelineView {
  rows: {
    id: string;
    label: string;
    ink: DishInkName;
    bars: { id: string; startSec: number; endSec: number; isDone: boolean }[];
  }[];
  totalSec: number;
}

// F5 · «Шкала»: the plan from the start, one row per track, grouped by dish; finished steps are
// marked. The bars do not move with the real pace (the forecast above does).
export const timelineView = (
  session: CookingSession,
  recipes: Record<string, Recipe>,
): TimelineView => {
  const list = session.recipes.flatMap(item => recipes[item.recipeId] ?? []);
  const schedule = plan(list);
  const rows = list.flatMap((recipe, dishIndex) =>
    recipe.tracks.flatMap(track => {
      const bars = recipe.steps
        .filter(step => step.trackId === track.id)
        .flatMap(step => {
          const planned = schedule.steps[step.id];
          const status = session.steps[step.id]?.status;
          return planned
            ? [
                {
                  id: step.id,
                  startSec: planned.startSec,
                  endSec: planned.endSec,
                  isDone: status === 'done' || status === 'skipped',
                },
              ]
            : [];
        });
      return bars.length > 0
        ? [{ id: `${recipe.id}:${track.id}`, label: track.label, ink: dishInk(dishIndex), bars }]
        : [];
    }),
  );
  return { rows, totalSec: schedule.totalSec };
};

export interface MiniPanelView {
  // `mini_panel_tapped.state`: a timer is ringing, timers run, or only steps are left.
  state: 'idle' | 'running' | 'ringing';
  // The nearest timer: a ringing one first, else the one that ends soonest.
  timer?: TimerView;
  // «+2»: the other timers that run or ring.
  moreCount: number;
  // «Крок 4 з 6 · Збий яйця»: the first step not done yet, when no timer runs.
  step?: { index: number; total: number; title: string; ink: DishInkName; process: ProcessGroup };
}

// F8 · Міні-панель готування: what the strip above the tab bar shows.
export const miniPanelView = (
  session: CookingSession,
  recipes: Record<string, Recipe>,
  now: number,
  options: { defaultCall: string },
): MiniPanelView => {
  const live = timerViews(session, recipes, now, options).filter(timer => timer.status !== 'done');
  const ringing = live.filter(timer => timer.status === 'ringing');
  const nearest =
    ringing.sort((a, b) => b.overdueSec - a.overdueSec)[0] ??
    [...live].sort((a, b) => a.remainingSec - b.remainingSec)[0];
  const current = stepViews(session, recipes, now).find(view => view.status === 'todo');
  return {
    state: ringing.length > 0 ? 'ringing' : nearest ? 'running' : 'idle',
    timer: nearest,
    moreCount: Math.max(0, live.length - 1),
    step: current && {
      index: current.index + 1,
      total: session.order.length,
      title: current.step.title,
      ink: current.ink,
      process: processGroup(current.step.process),
    },
  };
};

export interface RecipePlanView extends TimelineView {
  // «35 хв замість 50»: every step one after another.
  sequentialSec: number;
}

// E4 «Шкала», E7 «Доріжки»: the plan of one recipe being written, one row per track; nothing is
// cooked yet.
export const recipePlanView = (recipe: Recipe): RecipePlanView => {
  const schedule = plan([recipe]);
  const rows = recipe.tracks.flatMap(track => {
    const bars = recipe.steps
      .filter(step => step.trackId === track.id)
      .flatMap(step => {
        const planned = schedule.steps[step.id];
        return planned
          ? [{ id: step.id, startSec: planned.startSec, endSec: planned.endSec, isDone: false }]
          : [];
      });
    return bars.length > 0 ? [{ id: track.id, label: track.label, ink: dishInk(0), bars }] : [];
  });
  return { rows, totalSec: schedule.totalSec, sequentialSec: schedule.sequentialSec };
};
