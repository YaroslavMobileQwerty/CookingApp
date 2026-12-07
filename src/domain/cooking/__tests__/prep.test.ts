import { checklistItems, isPrepStep, prepSteps } from '~/domain/cooking/prep';
import { recipe, step, timerStep } from '~/domain/recipe/__tests__/fixtures';

const salad = recipe(
  'salad',
  [
    step('chop', { trackId: 'board' }),
    step('dress', { trackId: 'board', dependsOn: ['chop'] }),
    step('heat', { trackId: 'board', heat: 'low' }),
    timerStep('boil', 300),
    step('pan', { trackId: 't2' }),
  ],
  {
    tracks: [
      { id: 't1', kind: 'pot', label: 'каструля' },
      { id: 't2', kind: 'pan', label: 'сковорідка' },
      { id: 'board', kind: 'board', label: 'дошка' },
    ],
    ingredients: [{ id: 'i1', name: 'огірок', amount: 1, unit: 'pcs', optional: false }],
  },
);

describe('prep', () => {
  it('F1 · a prep step has nothing before it, no timer, no heat, and no stove', () => {
    expect(prepSteps(salad).map(item => item.id)).toEqual(['chop']);
    expect(isPrepStep(salad.steps[3]!, salad)).toBe(false);
  });

  it('F1 · the checklist holds the dish ingredients, then its cookware, keyed by dish', () => {
    expect(checklistItems(salad).map(item => item.key)).toEqual([
      'salad:ingredient:i1',
      'salad:cookware:t1',
      'salad:cookware:t2',
      'salad:cookware:board',
    ]);
  });
});
