import { plan } from '~/domain/cooking/planner';
import { createSession } from '~/domain/cooking/session';
import {
  addStep,
  appendIngredients,
  draftToRecipe,
  emptyDraft,
  emptyIngredient,
  setStepDuration,
  setStepPlace,
  updateStep,
} from '~/domain/recipe/draft';
import { validateRecipe } from '~/domain/recipe/validate';

import { recipe as fixtureRecipe, timerStep } from './fixtures';

// Plan 2.4 «Готово»: a recipe written in the editor cooks in the phase 1 engine unchanged.
const writtenInEditor = () => {
  let draft = {
    ...emptyDraft({ id: 'd1', method: 'manual', now: 1, visibility: 'private', locale: 'uk' }),
    title: 'Паста з соусом',
  };
  draft = appendIngredients(draft, [
    { ...emptyIngredient('i1', 'g'), name: 'Паста', amount: 200 },
    { ...emptyIngredient('i2', 'ml'), name: 'Томати', amount: 400 },
  ]);
  draft = addStep(draft, { id: 's1', place: 'pot', placeLabel: 'Каструля' });
  draft = updateStep(draft, 's1', step => ({
    ...step,
    title: 'Зварити пасту',
    attention: 'passive',
    ingredientIds: ['i1'],
  }));
  draft = setStepDuration(draft, 's1', 600);
  draft = addStep(draft, { id: 's2', place: 'other', placeLabel: 'Інше' });
  draft = setStepPlace(draft, 's2', 'pan', 'Сковорідка');
  draft = updateStep(draft, 's2', step => ({
    ...step,
    title: 'Зробити соус',
    dependsOn: [],
    ingredientIds: ['i2'],
  }));
  draft = setStepDuration(draft, 's2', 300);
  return draftToRecipe(draft, 'u1');
};

describe('a recipe from the editor in cooking mode', () => {
  it('passes the cooking check', () => {
    expect(validateRecipe(writtenInEditor())).toEqual([]);
  });

  it('lets the sauce cook while the pasta boils', () => {
    const recipe = writtenInEditor();
    const schedule = plan([recipe]);

    expect(schedule.order).toEqual(expect.arrayContaining(['s1', 's2']));
    expect(schedule.totalSec).toBe(600);
    expect(schedule.sequentialSec).toBe(900);
  });

  it('cooks together with another dish', () => {
    const recipe = writtenInEditor();
    const other = fixtureRecipe('r2', [timerStep('r2-s1', 420)]);
    const schedule = plan([recipe, other]);
    const stepRecipe = Object.fromEntries([
      ...recipe.steps.map(step => [step.id, recipe.id]),
      ...other.steps.map(step => [step.id, other.id]),
    ]);

    const session = createSession({
      id: 'c1',
      recipes: [recipe, other].map(dish => ({ recipeId: dish.id, servings: dish.servings })),
      order: schedule.order,
      stepRecipe,
      now: 0,
    });

    expect(Object.keys(session.steps)).toHaveLength(recipe.steps.length + other.steps.length);
    expect(session.steps.s1).toMatchObject({ recipeId: 'd1', status: 'todo' });
  });
});
