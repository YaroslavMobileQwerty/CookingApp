import {
  blockingTimers,
  countingTimers,
  isComplete,
  nearestTimer,
  nextTodoStep,
  ringingTimers,
  statusOf,
  stepCounts,
  totalOverdueSec,
} from '~/domain/cooking/selectors';
import { createSession, reduce } from '~/domain/cooking/session';
import type { CookingSession, SessionAction } from '~/domain/cooking/types';

const base = (): CookingSession =>
  createSession({
    id: 's',
    recipes: [{ recipeId: 'r', servings: 1 }],
    order: ['a', 'b', 'c', 'd'],
    stepRecipe: { a: 'r', b: 'r', c: 'r', d: 'r' },
    now: 0,
  });

const run = (actions: [SessionAction, number][]) =>
  actions.reduce((session, [action, now]) => reduce(session, action, now), base());

describe('selectors', () => {
  it('next todo step skips done and skipped gaps, then wraps, then ends', () => {
    const session = run([
      [{ type: 'completeStep', stepId: 'b' }, 0],
      [{ type: 'skipStep', stepId: 'c' }, 0],
    ]);
    expect(nextTodoStep(session, 'a')).toBe('d');
    expect(nextTodoStep(session, 'd')).toBe('a');
    expect(nextTodoStep(session)).toBe('a');
    const all = run([
      [{ type: 'completeStep', stepId: 'a' }, 0],
      [{ type: 'completeStep', stepId: 'b' }, 0],
      [{ type: 'completeStep', stepId: 'c' }, 0],
      [{ type: 'completeStep', stepId: 'd' }, 0],
    ]);
    expect(nextTodoStep(all, 'a')).toBeNull();
    expect(isComplete(all)).toBe(true);
  });

  it('blocking timers are the running dependencies, ringing ones included', () => {
    const session = run([
      [{ type: 'startStep', stepId: 'a', durationSec: 60 }, 0],
      [{ type: 'startStep', stepId: 'b', durationSec: 60 }, 0],
      [{ type: 'acknowledgeTimer', stepId: 'b' }, 70_000],
    ]);
    expect(blockingTimers(session, ['a', 'b', 'c'])).toEqual(['a']);
  });

  it('ringing, counting and nearest timers', () => {
    const session = run([
      [{ type: 'startStep', stepId: 'a', durationSec: 300 }, 0],
      [{ type: 'startStep', stepId: 'b', durationSec: 60 }, 0],
      [{ type: 'startStep', stepId: 'c', durationSec: 120 }, 0],
    ]);
    expect(statusOf(session, 'b', 90_000)).toBe('ringing');
    expect(ringingTimers(session, 90_000)).toEqual(['b']);
    expect(countingTimers(session, 90_000)).toEqual(['a', 'c']);
    expect(nearestTimer(session, 90_000)).toBe('b');
    expect(nearestTimer(session, 30_000)).toBe('b');
    expect(stepCounts(session)).toEqual({ total: 4, done: 0, skipped: 0, todo: 1, running: 3 });
  });

  it('total overdue time sums acknowledged timers', () => {
    const session = run([
      [{ type: 'startStep', stepId: 'a', durationSec: 60 }, 0],
      [{ type: 'acknowledgeTimer', stepId: 'a' }, 102_000],
    ]);
    expect(totalOverdueSec(session)).toBe(42);
  });
});
