import { createSession, reduce } from '~/domain/cooking/session';
import type { CookingSession, SessionAction } from '~/domain/cooking/types';

const MIN = 60_000;

const make = (order = ['a', 'b', 'c', 'd', 'e']): CookingSession =>
  createSession({
    id: 's1',
    recipes: [{ recipeId: 'r', servings: 2 }],
    order,
    stepRecipe: Object.fromEntries(order.map(id => [id, 'r'])),
    now: 0,
  });

const apply = (session: CookingSession, actions: [SessionAction, number][]) =>
  actions.reduce((current, [action, now]) => reduce(current, action, now), session);

describe('createSession', () => {
  it('starts every step as todo, except prep steps ticked on F1', () => {
    const session = createSession({
      id: 's',
      recipes: [{ recipeId: 'r', servings: 2 }],
      order: ['a', 'b'],
      stepRecipe: { a: 'r', b: 'r' },
      doneStepIds: ['a'],
      now: 5,
    });
    expect(session.steps.a).toEqual({ recipeId: 'r', status: 'done', completedAt: 5 });
    expect(session.steps.b).toEqual({ recipeId: 'r', status: 'todo' });
    expect(session.status).toBe('active');
  });
});

describe('reduce', () => {
  it('startStep: todo → running with endsAt, joins the block', () => {
    const next = reduce(make(), { type: 'startStep', stepId: 'a', durationSec: 60 }, 1000);
    expect(next.steps.a).toMatchObject({ status: 'running', startedAt: 1000, endsAt: 61_000 });
    expect(next.timers).toEqual(['a']);
  });

  it('completeStep: todo → done; not from running or done', () => {
    const session = make();
    const done = reduce(session, { type: 'completeStep', stepId: 'a' }, 10);
    expect(done.steps.a).toMatchObject({ status: 'done', completedAt: 10 });
    expect(reduce(done, { type: 'completeStep', stepId: 'a' }, 20)).toBe(done);
    const running = reduce(session, { type: 'startStep', stepId: 'b', durationSec: 60 }, 0);
    expect(reduce(running, { type: 'completeStep', stepId: 'b' }, 5)).toBe(running);
  });

  it('acknowledgeTimer: only a ringing timer', () => {
    const running = reduce(make(), { type: 'startStep', stepId: 'a', durationSec: 60 }, 0);
    expect(reduce(running, { type: 'acknowledgeTimer', stepId: 'a' }, 30_000)).toBe(running);
    const acknowledged = reduce(running, { type: 'acknowledgeTimer', stepId: 'a' }, 102_000);
    expect(acknowledged.steps.a).toMatchObject({ status: 'done', acknowledgedAt: 102_000 });
    expect(acknowledged.timers).toEqual(['a']);
  });

  it('adjustTimer: ±1 min, never below the 10 s floor, not while ringing', () => {
    const running = reduce(make(), { type: 'startStep', stepId: 'a', durationSec: 120 }, 0);
    const longer = reduce(running, { type: 'adjustTimer', stepId: 'a', deltaSec: 60 }, 0);
    expect(longer.steps.a?.endsAt).toBe(3 * MIN);
    const shorter = reduce(running, { type: 'adjustTimer', stepId: 'a', deltaSec: -60 }, 0);
    expect(shorter.steps.a?.endsAt).toBe(MIN);
    // 65 s left: −1 min would leave 5 s.
    expect(reduce(running, { type: 'adjustTimer', stepId: 'a', deltaSec: -60 }, 55_000)).toBe(
      running,
    );
    // 70 s left: −1 min leaves exactly 10 s.
    expect(
      reduce(running, { type: 'adjustTimer', stepId: 'a', deltaSec: -60 }, 50_000).steps.a?.endsAt,
    ).toBe(MIN);
    expect(reduce(running, { type: 'adjustTimer', stepId: 'a', deltaSec: 60 }, 3 * MIN)).toBe(
      running,
    );
  });

  it('extendTimer: a ringing timer gets a minute from now; a running one moves its end', () => {
    const running = reduce(make(), { type: 'startStep', stepId: 'a', durationSec: 60 }, 0);
    const extended = reduce(running, { type: 'extendTimer', stepId: 'a', addSec: 60 }, 90_000);
    expect(extended.steps.a).toMatchObject({ status: 'running', endsAt: 150_000 });
    const early = reduce(running, { type: 'extendTimer', stepId: 'a', addSec: 60 }, 30_000);
    expect(early.steps.a?.endsAt).toBe(120_000);
  });

  it('finishEarly: running → done', () => {
    const running = reduce(make(), { type: 'startStep', stepId: 'a', durationSec: 60 }, 0);
    expect(reduce(running, { type: 'finishEarly', stepId: 'a' }, 20_000).steps.a).toMatchObject({
      status: 'done',
      completedAt: 20_000,
    });
    expect(reduce(make(), { type: 'finishEarly', stepId: 'a' }, 0).steps.a?.status).toBe('todo');
  });

  it('cancelTimer: running → todo, leaves the block', () => {
    const running = reduce(make(), { type: 'startStep', stepId: 'a', durationSec: 60 }, 0);
    const cancelled = reduce(running, { type: 'cancelTimer', stepId: 'a' }, 5000);
    expect(cancelled.steps.a).toEqual({ recipeId: 'r', status: 'todo' });
    expect(cancelled.timers).toEqual([]);
  });

  it('skipStep and undoStep', () => {
    const skipped = reduce(make(), { type: 'skipStep', stepId: 'a' }, 0);
    expect(skipped.steps.a?.status).toBe('skipped');
    expect(reduce(skipped, { type: 'skipStep', stepId: 'a' }, 0)).toBe(skipped);
    expect(reduce(skipped, { type: 'undoStep', stepId: 'a' }, 0).steps.a?.status).toBe('todo');
    expect(reduce(make(), { type: 'undoStep', stepId: 'a' }, 0).steps.a?.status).toBe('todo');
  });

  it('undoStep on a done timer takes it out of the block', () => {
    const done = apply(make(), [
      [{ type: 'startStep', stepId: 'a', durationSec: 60 }, 0],
      [{ type: 'acknowledgeTimer', stepId: 'a' }, 70_000],
      [{ type: 'undoStep', stepId: 'a' }, 80_000],
    ]);
    expect(done.timers).toEqual([]);
    expect(done.steps.a).toEqual({ recipeId: 'r', status: 'todo' });
  });

  it('a done timer leaves the block when a new one needs its row', () => {
    const session = apply(make(), [
      [{ type: 'startStep', stepId: 'a', durationSec: 60 }, 0],
      [{ type: 'startStep', stepId: 'b', durationSec: 600 }, 0],
      [{ type: 'startStep', stepId: 'c', durationSec: 600 }, 0],
      [{ type: 'acknowledgeTimer', stepId: 'a' }, 61_000],
      [{ type: 'startStep', stepId: 'd', durationSec: 600 }, 62_000],
    ]);
    expect(session.timers).toEqual(['b', 'c', 'd']);
  });

  it('a fourth running timer opens a second row when nothing is done', () => {
    const session = apply(make(), [
      [{ type: 'startStep', stepId: 'a', durationSec: 600 }, 0],
      [{ type: 'startStep', stepId: 'b', durationSec: 600 }, 0],
      [{ type: 'startStep', stepId: 'c', durationSec: 600 }, 0],
      [{ type: 'startStep', stepId: 'd', durationSec: 600 }, 0],
    ]);
    expect(session.timers).toEqual(['a', 'b', 'c', 'd']);
  });

  it('finish and abandon close the session; nothing changes afterwards', () => {
    const finished = reduce(make(), { type: 'finish' }, 99);
    expect(finished).toMatchObject({ status: 'finished', endedAt: 99 });
    expect(reduce(finished, { type: 'completeStep', stepId: 'a' }, 100)).toBe(finished);
    expect(reduce(make(), { type: 'abandon' }, 5).status).toBe('abandoned');
  });

  it('an unknown step changes nothing', () => {
    const session = make();
    expect(reduce(session, { type: 'completeStep', stepId: 'zzz' }, 0)).toBe(session);
  });

  it('scenario «Макарони по-флотськи»: adjusted, overdue and cancelled timers', () => {
    const order = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];
    const end = apply(make(order), [
      [{ type: 'startStep', stepId: 's1', durationSec: 600 }, 0],
      [{ type: 'completeStep', stepId: 's2' }, 2 * MIN],
      [{ type: 'startStep', stepId: 's3', durationSec: 300 }, 3 * MIN],
      [{ type: 'adjustTimer', stepId: 's3', deltaSec: 60 }, 4 * MIN],
      [{ type: 'acknowledgeTimer', stepId: 's3' }, 9 * MIN + 30_000],
      [{ type: 'startStep', stepId: 's4', durationSec: 600 }, 10 * MIN],
      [{ type: 'acknowledgeTimer', stepId: 's1' }, 11 * MIN],
      [{ type: 'startStep', stepId: 's5', durationSec: 540 }, 11 * MIN],
      [{ type: 'cancelTimer', stepId: 's5' }, 12 * MIN],
      [{ type: 'startStep', stepId: 's5', durationSec: 540 }, 12 * MIN],
      [{ type: 'acknowledgeTimer', stepId: 's4' }, 20 * MIN],
      [{ type: 'extendTimer', stepId: 's5', addSec: 60 }, 21 * MIN + 10_000],
      [{ type: 'acknowledgeTimer', stepId: 's5' }, 22 * MIN + 10_000],
      [{ type: 'completeStep', stepId: 's6' }, 23 * MIN],
      [{ type: 'completeStep', stepId: 's7' }, 24 * MIN],
      [{ type: 'startStep', stepId: 's8', durationSec: 120 }, 24 * MIN],
      [{ type: 'acknowledgeTimer', stepId: 's8' }, 26 * MIN],
      [{ type: 'finish' }, 27 * MIN],
    ]);
    expect(end.status).toBe('finished');
    expect(order.every(id => end.steps[id]?.status === 'done')).toBe(true);
    expect(end.steps.s3?.acknowledgedAt! - end.steps.s3?.endsAt!).toBe(30_000);
    expect(end.steps.s1?.acknowledgedAt! - end.steps.s1?.endsAt!).toBe(MIN);
  });
});
