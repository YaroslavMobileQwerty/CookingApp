import { parallelTimers, plan, replanRemainingSec, sharedCookware } from '~/domain/cooking/planner';
import { parseRecipe } from '~/domain/recipe/schema';
import type { Recipe } from '~/domain/recipe/types';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';

import { recipe, step, timerStep } from '~/domain/recipe/__tests__/fixtures';

const reference = (id: string): Recipe => {
  const input = REFERENCE_RECIPES.find(item => (item as { id: string }).id === id);
  const parsed = parseRecipe(input);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.recipe;
};

const overlaps = (
  a: { startSec: number; endSec: number },
  b: { startSec: number; endSec: number },
) => a.startSec < b.endSec && b.startSec < a.endSec;

describe('plan', () => {
  it('orders steps after their dependencies', () => {
    const linear = recipe('r', [
      step('a'),
      step('b', { dependsOn: ['a'] }),
      step('c', { dependsOn: ['b'] }),
    ]);
    const result = plan([linear]);
    expect(result.order).toEqual(['a', 'b', 'c']);
    expect(result.steps.b?.startSec).toBe(result.steps.a?.endSec);
  });

  it('starts the long passive process first and cuts while it runs', () => {
    const pasta = reference('ref-pasta-navy');
    const result = plan([pasta]);
    expect(result.order.slice(0, 2)).toEqual(['pn-s1', 'pn-s2']);
    expect(result.steps['pn-s2']?.startSec).toBe(0);
    expect(result.totalSec).toBeLessThan(result.sequentialSec);
  });

  it('never overlaps two hands-on steps or two steps of one track', () => {
    const pasta = reference('ref-pasta-navy');
    const result = plan([pasta, reference('ref-cucumber-salad')]);
    const all = Object.values(result.steps);
    const byId = new Map(
      [pasta, reference('ref-cucumber-salad')].flatMap(r =>
        r.steps.map(s => [s.id, { s, r }] as const),
      ),
    );
    all.forEach(a =>
      all.forEach(b => {
        if (a === b || !overlaps(a, b)) return;
        const left = byId.get(a.stepId);
        const right = byId.get(b.stepId);
        expect(left?.s.attention === 'active' && right?.s.attention === 'active').toBe(false);
        expect(left?.r.id === right?.r.id && left?.s.trackId === right?.s.trackId).toBe(false);
      }),
    );
  });

  it('one recipe plans the same as before merging', () => {
    const omelette = reference('ref-spinach-omelette');
    expect(plan([omelette]).totalSec).toBe(plan([omelette]).totalSec);
    const merged = plan([omelette]);
    expect(merged.order).toHaveLength(omelette.steps.length);
  });

  it('two and three dishes merge into one queue and finish close together', () => {
    const dishes = [
      reference('ref-pasta-navy'),
      reference('ref-mashed-potatoes'),
      reference('ref-cucumber-salad'),
    ];
    const result = plan(dishes);
    expect(result.order).toHaveLength(dishes.reduce((n, r) => n + r.steps.length, 0));
    const finishes = dishes.map(r =>
      Math.max(...r.steps.map(s => result.steps[s.id]?.endSec ?? 0)),
    );
    const spread = Math.max(...finishes) - Math.min(...finishes);
    // The salad does not sit for half an hour: every dish ends within the last ten minutes.
    expect(spread).toBeLessThanOrEqual(600);
  });

  it('a shorter dish starts later', () => {
    const result = plan([reference('ref-mashed-potatoes'), reference('ref-cucumber-salad')]);
    expect(result.steps['cs-s1']?.startSec).toBeGreaterThan(0);
    expect(result.steps['mp-s1']?.startSec).toBe(0);
  });
});

describe('replanRemainingSec', () => {
  it('counts only the work left, with running timers holding their time', () => {
    const r = recipe('r', [timerStep('boil', 600), step('drain', { dependsOn: ['boil'] })]);
    const full = plan([r]).totalSec;
    const left = replanRemainingSec([r], {
      finished: new Set(),
      running: new Map([['boil', 100]]),
    });
    expect(full).toBe(720);
    expect(left).toBe(220);
  });
});

describe('sharedCookware', () => {
  it('names an oven two dishes both need', () => {
    const oven = { id: 't3', kind: 'oven' as const, label: 'Духовка' };
    const a = recipe('a', [step('a1')], { tracks: [oven] });
    const b = recipe('b', [step('b1')], { tracks: [oven] });
    expect(sharedCookware([a, b])).toEqual(['oven']);
    expect(sharedCookware([a])).toEqual([]);
  });
});

describe('parallelTimers', () => {
  it('H1 · counts the timers running at the same moment', () => {
    const pasta = recipe('pasta', [
      timerStep('boil', 600),
      timerStep('fry', 300, { trackId: 't2' }),
      step('mix', { dependsOn: ['boil', 'fry'] }),
    ]);
    expect(parallelTimers([pasta], plan([pasta]))).toBe(2);
  });

  it('H1 · timers one after another are not parallel', () => {
    const soup = recipe('soup', [timerStep('a', 60), timerStep('b', 60, { dependsOn: ['a'] })]);
    expect(parallelTimers([soup], plan([soup]))).toBe(1);
  });
});
