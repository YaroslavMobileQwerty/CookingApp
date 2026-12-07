import { plan } from '~/domain/cooking/planner';
import {
  adoptQuickTimers,
  canStartQuickTimer,
  createTimersSession,
  isQuickTimer,
  isTimersOnly,
  QUICK_TIMER_MAX_SEC,
  QUICK_TIMER_MINUTES,
  QUICK_TIMER_SECONDS,
  quickTimerLabel,
  setDurationPart,
  splitDuration,
} from '~/domain/cooking/quickTimer';
import { createSession, reduce } from '~/domain/cooking/session';
import type { CookingSession } from '~/domain/cooking/types';
import { ongoingView, quickTimerInk, timerSpec, timerViews } from '~/domain/cooking/view';
import { recipe, step, timerStep } from '~/domain/recipe/__tests__/fixtures';
import type { Recipe } from '~/domain/recipe/types';

const pasta = recipe('pasta', [step('salt'), timerStep('boil', 600, { timerLabel: 'макарони' })], {
  title: 'Паста',
});
const salad = recipe('salad', [step('cut')], { title: 'Салат' });
const recipes: Record<string, Recipe> = { pasta, salad };

const cooking = (ids: string[]): CookingSession => {
  const chosen = ids.map(id => recipes[id] as Recipe);
  const schedule = plan(chosen);
  return createSession({
    id: 's',
    recipes: ids.map(recipeId => ({ recipeId, servings: 2 })),
    order: schedule.order,
    stepRecipe: Object.fromEntries(
      chosen.flatMap(item => item.steps.map(each => [each.id, item.id])),
    ),
    now: 0,
  });
};

const startQuick = (session: CookingSession, stepId: string, durationSec: number, now = 0) =>
  reduce(
    session,
    {
      type: 'startQuickTimer',
      stepId,
      durationSec,
      timer: { process: 'boil', label: 'яйця' },
    },
    now,
  );

describe('quick timer · duration controls', () => {
  it('the wheels hold every minute up to 3 h and seconds by five', () => {
    expect(QUICK_TIMER_MINUTES).toHaveLength(181);
    expect(QUICK_TIMER_MINUTES.at(-1)).toBe(180);
    expect(QUICK_TIMER_SECONDS).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  });

  it('a wheel sets its part and keeps the other, within 0 and 3 h', () => {
    expect(setDurationPart(0, 'min', 2)).toBe(120);
    expect(setDurationPart(125, 'sec', 30)).toBe(150);
    expect(setDurationPart(150, 'min', 0)).toBe(30);
    expect(setDurationPart(0, 'sec', -5)).toBe(0);
    expect(setDurationPart(0, 'sec', 70)).toBe(55);
    expect(setDurationPart(30, 'min', 180)).toBe(QUICK_TIMER_MAX_SEC);
    expect(setDurationPart(QUICK_TIMER_MAX_SEC, 'sec', 30)).toBe(QUICK_TIMER_MAX_SEC);
    expect(splitDuration(185)).toEqual({ minutes: 3, seconds: 5 });
  });

  it('«Запустити» is off at zero time and below 10 s', () => {
    expect(canStartQuickTimer(0)).toBe(false);
    expect(canStartQuickTimer(5)).toBe(false);
    expect(canStartQuickTimer(10)).toBe(true);
    expect(canStartQuickTimer(QUICK_TIMER_MAX_SEC + 1)).toBe(false);
  });

  it('an empty name falls back to the process, a long one is cut to 14', () => {
    expect(quickTimerLabel('  ', 'варю')).toBe('варю');
    expect(quickTimerLabel('дуже довга назва таймера', 'варю')).toHaveLength(14);
  });
});

describe('quick timer · session', () => {
  it('starts running in a timers-only session', () => {
    const session = startQuick(createTimersSession({ id: 'q', now: 0 }), 'quick-1', 300, 1000);

    expect(isTimersOnly(session)).toBe(true);
    expect(isQuickTimer(session, 'quick-1')).toBe(true);
    expect(session.timers).toEqual(['quick-1']);
    expect(session.steps['quick-1']).toMatchObject({
      status: 'running',
      recipeId: '',
      endsAt: 301_000,
    });
    expect(session.order).toEqual([]);
  });

  it('ignores a zero duration and a known step id', () => {
    const empty = createTimersSession({ id: 'q', now: 0 });
    expect(startQuick(empty, 'quick-1', 0)).toBe(empty);
    const started = startQuick(empty, 'quick-1', 60);
    expect(startQuick(started, 'quick-1', 60)).toBe(started);
  });

  it('a cancelled quick timer leaves the session', () => {
    const started = startQuick(cooking(['pasta']), 'quick-1', 60);
    const cancelled = reduce(started, { type: 'cancelTimer', stepId: 'quick-1' }, 10_000);

    expect(cancelled.timers).toEqual([]);
    expect(cancelled.steps['quick-1']).toBeUndefined();
    expect(isQuickTimer(cancelled, 'quick-1')).toBe(false);
  });

  it('a recipe session adopts the timers of a timers-only one, first in the block', () => {
    const timersOnly = startQuick(createTimersSession({ id: 'q', now: 0 }), 'quick-1', 300);
    const next = startQuick(cooking(['pasta']), 'other', 60);
    const adopted = adoptQuickTimers(next, timersOnly);

    expect(adopted.timers[0]).toBe('quick-1');
    expect(adopted.quick?.['quick-1']).toEqual({ process: 'boil', label: 'яйця' });
    expect(adopted.steps['quick-1']?.endsAt).toBe(300_000);
    expect(adoptQuickTimers(next, cooking(['salad']))).toBe(next);
    expect(adoptQuickTimers(next, null)).toBe(next);
  });
});

describe('quick timer · view', () => {
  it('a quick timer is graphite only with several dishes', () => {
    expect(quickTimerInk(cooking(['pasta']))).toBe('first');
    expect(quickTimerInk(cooking(['pasta', 'salad']))).toBe('none');
    expect(quickTimerInk(createTimersSession({ id: 'q', now: 0 }))).toBe('first');
  });

  it('timerSpec reads a quick timer from the session and a step timer from its recipe', () => {
    const session = startQuick(cooking(['pasta', 'salad']), 'quick-1', 60);
    const withStep = reduce(session, { type: 'startStep', stepId: 'boil', durationSec: 600 }, 0);

    expect(timerSpec(withStep, recipes, 'quick-1')).toMatchObject({
      label: 'яйця',
      ink: 'none',
      process: 'pot',
      recipe: undefined,
    });
    expect(timerSpec(withStep, recipes, 'boil')).toMatchObject({
      label: 'макарони',
      ink: 'first',
    });
    expect(timerSpec(withStep, recipes, 'missing')).toBeNull();
    expect(
      timerViews(withStep, recipes, 0, { defaultCall: 'Пора зняти' }).map(view => view.label),
    ).toEqual(['яйця', 'макарони']);
  });

  it('F9 · the ongoing view lists running timers in start order, focus on the soonest end', () => {
    const session = reduce(
      startQuick(cooking(['pasta', 'salad']), 'quick-1', 900),
      { type: 'startStep', stepId: 'boil', durationSec: 600 },
      0,
    );
    const view = ongoingView(session, recipes, 1000);

    expect(view.timers.map(timer => [timer.stepId, timer.dish])).toEqual([
      ['quick-1', undefined],
      ['boil', 'Паста'],
    ]);
    expect(view.focusId).toBe('boil');
    expect(ongoingView(session, recipes, 700_000).timers[1]?.isRinging).toBe(true);
  });

  it('F9 · no dish names with one dish, nothing when no timer runs', () => {
    const single = reduce(
      cooking(['pasta']),
      { type: 'startStep', stepId: 'boil', durationSec: 600 },
      0,
    );

    expect(ongoingView(single, recipes, 0).timers[0]?.dish).toBeUndefined();
    expect(ongoingView(cooking(['pasta']), recipes, 0)).toEqual({ timers: [], focusId: null });
  });
});
