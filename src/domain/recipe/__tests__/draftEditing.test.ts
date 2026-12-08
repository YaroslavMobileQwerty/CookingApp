import {
  addIngredientGroup,
  addStep,
  appendIngredients,
  applyIngredientOrder,
  applyParallel,
  canSaveReview,
  confirmAllReviewMarks,
  confirmReviewMark,
  dependentSteps,
  draftToRecipe,
  emptyDraft,
  emptyIngredient,
  ingredientListItems,
  type RecipeDraft,
  recipeToDraft,
  removeDraftStep,
  reorderSteps,
  revertParallel,
  setLinkedStepDuration,
  setStepDuration,
  setStepPlace,
  setWaitsForTimer,
  stepPlace,
  unconfirmedMarks,
  waitsForTimer,
} from '~/domain/recipe/draft';
import { validateRecipe } from '~/domain/recipe/validate';

const draft = (overrides: Partial<RecipeDraft> = {}): RecipeDraft => ({
  ...emptyDraft({ id: 'd1', method: 'manual', now: 100, visibility: 'private', locale: 'uk' }),
  ...overrides,
});

const named = (id: string, name: string) => ({ ...emptyIngredient(id), name, amount: 100 });

describe('ingredient groups (E3)', () => {
  it('lists rows without a group first, then each heading with its rows', () => {
    let current = appendIngredients(draft(), [named('i1', 'Сіль')]);
    current = addIngredientGroup(current, 'g1');
    current = appendIngredients(current, [named('i2', 'Вершки')]);

    expect(ingredientListItems(current).map(item => item.kind)).toEqual([
      'ingredient',
      'group',
      'ingredient',
    ]);
    expect(current.ingredients[1]?.group).toBe('g1');
  });

  it('puts a dragged row under the heading above it', () => {
    let current = addIngredientGroup(draft(), 'g1');
    current = appendIngredients(current, [named('i1', 'Вершки')]);
    const [group, row] = ingredientListItems(current);
    if (!group || !row) throw new Error('two items expected');

    const moved = applyIngredientOrder(current, [row, group]);

    expect(moved.ingredients[0]?.group).toBeUndefined();
    expect(ingredientListItems(moved)[0]?.kind).toBe('ingredient');
  });

  it('gives the recipe the heading names and drops empty headings', () => {
    let current = addIngredientGroup(draft({ title: 'Паста' }), 'g1');
    current = {
      ...current,
      ingredientGroups: [{ id: 'g1', name: ' для соусу ' }],
    };
    current = appendIngredients(current, [named('i1', 'Вершки')]);
    current = addIngredientGroup(current, 'g2');
    current = appendIngredients(current, [named('i2', 'Сир')]);

    const recipe = draftToRecipe(current, 'u1');

    expect(recipe.ingredients[0]?.group).toBe('для соусу');
    expect(recipe.ingredients[1]).not.toHaveProperty('group');
  });

  it('turns group names back into headings when a recipe is opened for editing', () => {
    let current = addIngredientGroup(draft({ title: 'Паста' }), 'g1');
    current = { ...current, ingredientGroups: [{ id: 'g1', name: 'для соусу' }] };
    current = appendIngredients(current, [named('i1', 'Вершки')]);
    const reopened = recipeToDraft(draftToRecipe(current, 'u1'), { method: 'manual', now: 1 });

    expect(reopened.ingredientGroups).toEqual([{ id: 'group-1', name: 'для соусу' }]);
    expect(reopened.ingredients[0]?.group).toBe('group-1');
  });
});

describe('steps (E4)', () => {
  const twoSteps = () => {
    let current = addStep(draft({ title: 'Суп' }), {
      id: 's1',
      place: 'pot',
      placeLabel: 'Каструля',
    });
    current = addStep(current, { id: 's2', place: 'board', placeLabel: 'Дошка' });
    return current;
  };

  // Pasta boils 10 min (timer), the sauce is chopped meanwhile, the pasta is drained after.
  const pastaSteps = () => {
    let current = twoSteps();
    current = setLinkedStepDuration(current, 's1', 600);
    current = addStep(current, { id: 's3', place: 'pan', placeLabel: 'Сковорідка' });
    return current;
  };
  const links = (current: RecipeDraft) =>
    Object.fromEntries(current.steps.map(step => [step.id, step.dependsOn]));

  it('adds a step after the one before it, on the track of its place', () => {
    const current = twoSteps();

    expect(current.steps[1]).toMatchObject({ dependsOn: ['s1'], process: 'chop' });
    expect(current.tracks.map(track => track.kind)).toEqual(['pot', 'board']);
  });

  it('moves a step to another place and drops the track nobody uses', () => {
    const current = setStepPlace(twoSteps(), 's2', 'pot', 'Каструля');

    expect(current.tracks.map(track => track.kind)).toEqual(['pot']);
    expect(current.steps[1]).toMatchObject({ trackId: 'track-pot', process: 'boil' });
    expect(stepPlace(current.tracks, current.steps[1] ?? current.steps[0]!)).toBe('pot');
  });

  it('gives a timed step a timer label from its short name, and «Без таймера» removes both', () => {
    let current = twoSteps();
    current = {
      ...current,
      steps: current.steps.map(step => ({ ...step, title: 'Звари бульйон' })),
    };

    const timed = setStepDuration(current, 's1', 600);
    expect(timed.steps[0]).toMatchObject({ durationSec: 600, timerLabel: 'Звари бульйон' });

    const untimed = setStepDuration(timed, 's1', undefined);
    expect(untimed.steps[0]).not.toHaveProperty('durationSec');
    expect(untimed.steps[0]).not.toHaveProperty('timerLabel');
  });

  it('removes and reorders steps', () => {
    const removed = removeDraftStep(twoSteps(), 's1');
    expect(removed.steps.map(step => step.id)).toEqual(['s2']);
    expect(removed.steps[0]?.dependsOn).toEqual([]);
    expect(removed.tracks.map(track => track.kind)).toEqual(['board']);

    const reordered = reorderSteps(twoSteps(), ['s2', 's1']);
    expect(reordered.steps.map(step => step.id)).toEqual(['s2', 's1']);
    expect(links(reordered)).toEqual({ s2: [], s1: ['s2'] });
  });

  it('knows the steps that wait for a step, so no link makes a loop', () => {
    let current = twoSteps();
    current = addStep(current, { id: 's3', place: 'pan', placeLabel: 'Сковорідка' });

    expect(dependentSteps(current.steps, 's1')).toEqual(new Set(['s2', 's3']));
    expect(dependentSteps(current.steps, 's3')).toEqual(new Set());
  });

  it('a step with a timer is passive and the next steps do not wait for it by default', () => {
    const current = pastaSteps();

    expect(current.steps.map(step => step.attention)).toEqual(['passive', 'active', 'active']);
    expect(links(current)).toEqual({ s1: [], s2: [], s3: ['s2'] });
    expect(waitsForTimer(current.steps, 's1')).toBe(false);
  });

  it('«Наступний крок чекає на таймер» makes the steps up to the next active one wait', () => {
    const on = setWaitsForTimer(pastaSteps(), 's1', true);
    expect(links(on)).toEqual({ s1: [], s2: ['s1'], s3: ['s2'] });
    expect(waitsForTimer(on.steps, 's1')).toBe(true);

    const off = setWaitsForTimer(on, 's1', false);
    expect(links(off)).toEqual({ s1: [], s2: [], s3: ['s2'] });
  });

  it('a timer that is taken away makes the step hold the cook again', () => {
    const untimed = setLinkedStepDuration(pastaSteps(), 's1', undefined);

    expect(untimed.steps[0]?.attention).toBe('active');
    expect(links(untimed)).toEqual({ s1: [], s2: ['s1'], s3: ['s2'] });
  });

  it('a new duration on a timer keeps its toggle', () => {
    const on = setWaitsForTimer(pastaSteps(), 's1', true);

    expect(links(setLinkedStepDuration(on, 's1', 720))).toEqual(links(on));
  });

  it('removing a step hands its link to the steps that waited for it', () => {
    expect(links(removeDraftStep(pastaSteps(), 's2'))).toEqual({ s1: [], s3: [] });
    expect(links(removeDraftStep(twoSteps(), 's1'))).toEqual({ s2: [] });
  });

  it('reordering by hand lays the steps out again, each timer keeping its toggle', () => {
    const on = setWaitsForTimer(pastaSteps(), 's1', true);
    const reordered = reorderSteps(on, ['s2', 's1', 's3']);

    expect(links(reordered)).toEqual({ s2: [], s1: ['s2'], s3: ['s1'] });
  });

  it('keeps the links of a parallel layout that the change does not touch', () => {
    const layout = {
      ...pastaSteps(),
      steps: pastaSteps().steps.map(step =>
        step.id === 's3' ? { ...step, dependsOn: ['s1', 's2'] } : step,
      ),
    };

    const added = addStep(layout, { id: 's4', place: 'board', placeLabel: 'Дошка' });
    expect(links(added)).toEqual({ s1: [], s2: [], s3: ['s1', 's2'], s4: ['s3'] });
  });

  it('builds a valid recipe from written steps', () => {
    let current = twoSteps();
    current = {
      ...current,
      steps: current.steps.map(step => ({ ...step, title: `Крок ${step.id}` })),
    };
    current = setStepDuration(current, 's1', 300);

    expect(validateRecipe(draftToRecipe(current, 'u1'))).toEqual([]);
  });

  it('keeps the steps before «Розкласти паралельно» for «Скасувати розкладку»', () => {
    const before = twoSteps();
    const proposal = {
      tracks: before.tracks,
      steps: before.steps.map(step => ({ ...step, dependsOn: [] })),
    };

    const parallel = applyParallel(before, proposal);
    expect(parallel.steps[1]?.dependsOn).toEqual([]);
    expect(parallel.beforeParallel?.steps[1]?.dependsOn).toEqual(['s1']);

    const again = applyParallel(parallel, proposal);
    expect(again.beforeParallel?.steps[1]?.dependsOn).toEqual(['s1']);

    const reverted = revertParallel(parallel);
    expect(reverted.steps[1]?.dependsOn).toEqual(['s1']);
    expect(reverted).not.toHaveProperty('beforeParallel');
  });
});

describe('review (E7)', () => {
  const reviewed = () =>
    draft({
      review: {
        source: 'parallelize',
        marks: [
          { stepId: 's1', field: 'duration' },
          { stepId: 's1', field: 'track' },
        ],
        confirmed: [],
        changed: 0,
      },
    });

  it('waits for unsure timer durations before saving', () => {
    const current = reviewed();
    expect(canSaveReview(current.review!)).toBe(false);

    const confirmed = confirmReviewMark(current, { stepId: 's1', field: 'duration' }, true);
    expect(canSaveReview(confirmed.review!)).toBe(true);
    expect(confirmed.review?.changed).toBe(1);
    expect(unconfirmedMarks(confirmed.review!)).toEqual([{ stepId: 's1', field: 'track' }]);
  });

  it('confirms everything at once', () => {
    const confirmed = confirmAllReviewMarks(reviewed());
    expect(unconfirmedMarks(confirmed.review!)).toEqual([]);
  });
});
