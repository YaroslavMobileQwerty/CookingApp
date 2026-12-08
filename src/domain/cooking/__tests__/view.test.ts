import { plan } from '~/domain/cooking/planner';
import { createSession, reduce } from '~/domain/cooking/session';
import type { CookingSession } from '~/domain/cooking/types';
import {
  dishInk,
  forecastFinishAt,
  liveActivityView,
  miniPanelView,
  stepViews,
  timelineView,
  timerViews,
} from '~/domain/cooking/view';
import { recipe, step, timerStep } from '~/domain/recipe/__tests__/fixtures';
import type { Recipe } from '~/domain/recipe/types';

const pasta = recipe(
  'pasta',
  [
    step('salt', { ingredientIds: ['i1'] }),
    timerStep('boil', 600, {
      dependsOn: ['salt'],
      ringLabel: 'Пора злити',
      timerLabel: 'макарони',
    }),
  ],
  {
    ingredients: [{ id: 'i1', name: 'сіль', amount: 10, unit: 'g', optional: false }],
    servings: 2,
  },
);
const salad = recipe('salad', [step('cut', { trackId: 't2' })]);
const recipes: Record<string, Recipe> = { pasta, salad };

const session = (): CookingSession => {
  const schedule = plan([pasta, salad]);
  return createSession({
    id: 's',
    recipes: [
      { recipeId: 'pasta', servings: 4 },
      { recipeId: 'salad', servings: 2 },
    ],
    order: schedule.order,
    stepRecipe: { salt: 'pasta', boil: 'pasta', cut: 'salad' },
    now: 0,
  });
};

describe('cooking view', () => {
  it('names dish inks by session order', () => {
    expect([0, 1, 2, 3].map(dishInk)).toEqual(['first', 'second', 'third', 'first']);
  });

  it('F2 · a step view carries its dish, ink, track and scaled ingredients', () => {
    const views = stepViews(session(), recipes, 0);
    const salt = views.find(view => view.step.id === 'salt');
    const cut = views.find(view => view.step.id === 'cut');

    expect(views).toHaveLength(3);
    expect(salt).toMatchObject({ ink: 'first', dishIndex: 0, trackLabel: 'pot', status: 'todo' });
    expect(salt?.ingredients).toEqual([expect.objectContaining({ id: 'i1', amount: 20 })]);
    expect(cut).toMatchObject({ ink: 'second', dishIndex: 1, trackLabel: 'pan' });
  });

  it('F2 · a timer view follows the timer from running to ringing to done', () => {
    let current = reduce(session(), { type: 'completeStep', stepId: 'salt' }, 0);
    current = reduce(current, { type: 'startStep', stepId: 'boil', durationSec: 600 }, 0);
    const options = {
      defaultCall: 'Готово!',
      hints: { boil: { text: 'помішай', until: 30_000 } },
    };

    const [running] = timerViews(current, recipes, 10_000, options);
    expect(running).toMatchObject({
      stepId: 'boil',
      label: 'макарони',
      call: 'Пора злити',
      status: 'running',
      remainingSec: 590,
      hint: 'помішай',
      process: 'pot',
    });

    const [ringing] = timerViews(current, recipes, 642_000, options);
    expect(ringing).toMatchObject({ status: 'ringing', overdueSec: 42, hint: undefined });

    current = reduce(current, { type: 'acknowledgeTimer', stepId: 'boil' }, 650_000);
    expect(timerViews(current, recipes, 650_000, options)[0]?.status).toBe('done');
  });

  it('F5 · the forecast shrinks as steps are done', () => {
    const start = session();
    const before = forecastFinishAt(start, recipes, 0);
    const after = forecastFinishAt(
      reduce(start, { type: 'completeStep', stepId: 'salt' }, 0),
      recipes,
      0,
    );

    expect(before).toBeGreaterThan(0);
    expect(after).toBeLessThan(before);
  });

  it('F5 · the timeline has a row per track, grouped by dish, with done bars marked', () => {
    const current = reduce(session(), { type: 'completeStep', stepId: 'salt' }, 0);
    const { rows, totalSec } = timelineView(current, recipes);

    expect(rows.map(row => [row.id, row.ink])).toEqual([
      ['pasta:t1', 'first'],
      ['salad:t2', 'second'],
    ]);
    expect(rows[0]?.bars.map(bar => [bar.id, bar.isDone])).toEqual([
      ['salt', true],
      ['boil', false],
    ]);
    expect(totalSec).toBeGreaterThanOrEqual(600);
  });
  it('F8 · the mini panel shows the current step, then the nearest timer, then the ringing one', () => {
    const fry = recipe('fry', [timerStep('sear', 120)]);
    const both: Record<string, Recipe> = { pasta, fry };
    let current = createSession({
      id: 's2',
      recipes: [
        { recipeId: 'pasta', servings: 2 },
        { recipeId: 'fry', servings: 2 },
      ],
      order: ['salt', 'boil', 'sear'],
      stepRecipe: { salt: 'pasta', boil: 'pasta', sear: 'fry' },
      now: 0,
    });
    const options = { defaultCall: 'Готово!' };

    expect(miniPanelView(current, both, 0, options)).toMatchObject({
      state: 'idle',
      moreCount: 0,
      step: { index: 1, total: 3, title: expect.any(String) },
    });

    current = reduce(current, { type: 'completeStep', stepId: 'salt' }, 0);
    current = reduce(current, { type: 'startStep', stepId: 'boil', durationSec: 600 }, 0);
    current = reduce(current, { type: 'startStep', stepId: 'sear', durationSec: 120 }, 0);
    const running = miniPanelView(current, both, 60_000, options);
    expect(running).toMatchObject({ state: 'running', moreCount: 1 });
    expect(running.timer).toMatchObject({ stepId: 'sear', remainingSec: 60, ink: 'second' });

    const ringing = miniPanelView(current, both, 130_000, options);
    expect(ringing).toMatchObject({ state: 'ringing', moreCount: 1 });
    expect(ringing.timer).toMatchObject({ stepId: 'sear', status: 'ringing' });
  });
});

describe('F9 · Live Activity', () => {
  const soup = recipe(
    'soup',
    [timerStep('broth', 1200, { timerLabel: 'бульйон' }), timerStep('egg', 300)],
    { title: 'Суп' },
  );
  const both: Record<string, Recipe> = { ...recipes, soup };
  const twoDishes = (): CookingSession =>
    createSession({
      id: 's2',
      recipes: [
        { recipeId: 'pasta', servings: 2 },
        { recipeId: 'soup', servings: 2 },
      ],
      order: ['salt', 'boil', 'broth', 'egg'],
      stepRecipe: { salt: 'pasta', boil: 'pasta', broth: 'soup', egg: 'soup' },
      now: 0,
    });
  const start = (from: CookingSession, stepId: string, durationSec: number, now: number) =>
    reduce(from, { type: 'startStep', stepId, durationSec }, now);

  it('shows nothing until the first timer starts', () => {
    expect(liveActivityView(twoDishes(), both, 0)).toBeNull();
  });

  it('lists the timers in the order they end, with the step the cook is on', () => {
    let current = start(twoDishes(), 'broth', 1200, 0);
    current = start(current, 'boil', 600, 1000);

    expect(liveActivityView(current, both, 2000)).toEqual({
      timers: [
        {
          stepId: 'boil',
          label: 'макарони',
          dish: pasta.title,
          ink: 'first',
          process: 'pot',
          startedAt: 1000,
          endsAt: 601_000,
          isRinging: false,
        },
        expect.objectContaining({
          stepId: 'broth',
          label: 'бульйон',
          dish: 'Суп',
          ink: 'second',
          endsAt: 1_200_000,
        }),
      ],
      step: { dish: pasta.title, index: 1, total: 4 },
    });
  });

  it('shows the timer that rings, in its dish ink', () => {
    const current = start(twoDishes(), 'egg', 300, 0);
    const view = liveActivityView(current, both, 301_000);

    expect(view?.timers).toHaveLength(1);
    expect(view?.timers[0]).toMatchObject({ stepId: 'egg', isRinging: true, ink: 'second' });
  });

  it('has no step line once no step is left to do', () => {
    let current = reduce(twoDishes(), { type: 'completeStep', stepId: 'salt' }, 0);
    current = start(current, 'boil', 600, 0);
    current = start(current, 'broth', 1200, 0);
    current = start(current, 'egg', 300, 0);

    expect(liveActivityView(current, both, 1000)?.step).toBeNull();
  });

  it('goes away when the session closes', () => {
    const current = reduce(start(twoDishes(), 'egg', 300, 0), { type: 'abandon' }, 1000);
    expect(liveActivityView(current, both, 1000)).toBeNull();
  });
});
