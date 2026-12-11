import {
  clampServings,
  draftToRecipe,
  emptyDraft,
  emptyIngredient,
  isDraftBlank,
  publishIssues,
  pruneTracks,
  type RecipeDraft,
  recipeToDraft,
  removeIngredient,
  removeStep,
  trackForPlace,
} from '~/domain/recipe/draft';
import type { Step } from '~/domain/recipe/types';
import { validateRecipe } from '~/domain/recipe/validate';

const step = (id: string, overrides: Partial<Step> = {}): Step => ({
  id,
  trackId: 'track-pot',
  title: `Крок ${id}`,
  text: '',
  process: 'other',
  attention: 'active',
  dependsOn: [],
  ingredientIds: [],
  ...overrides,
});

const draft = (overrides: Partial<RecipeDraft> = {}): RecipeDraft => ({
  ...emptyDraft({ id: 'd1', method: 'manual', now: 100, visibility: 'private', locale: 'uk' }),
  ...overrides,
});

describe('emptyDraft', () => {
  it('starts on the basics with two servings and nothing written', () => {
    expect(draft()).toMatchObject({ step: 'basics', servings: 2, title: '', steps: [] });
  });
});

describe('isDraftBlank', () => {
  it('is blank until something is typed, picked or added', () => {
    expect(isDraftBlank(draft())).toBe(true);
    expect(isDraftBlank(draft({ title: '   ' }))).toBe(true);
    expect(isDraftBlank(draft({ title: 'Борщ' }))).toBe(false);
    expect(isDraftBlank(draft({ description: 'Смачно' }))).toBe(false);
    expect(isDraftBlank(draft({ coverPhoto: 'file:///cover.jpg' }))).toBe(false);
    expect(isDraftBlank(draft({ servings: 4 }))).toBe(false);
    expect(isDraftBlank(draft({ tags: ['soup'] }))).toBe(false);
    expect(isDraftBlank(draft({ ingredients: [emptyIngredient('i1')] }))).toBe(false);
    expect(isDraftBlank(draft({ steps: [step('s1')] }))).toBe(false);
  });
});

describe('clampServings', () => {
  it('keeps servings between 1 and 24', () => {
    expect([0, 1, 7.4, 24, 30].map(clampServings)).toEqual([1, 1, 7, 24, 24]);
  });
});

describe('publishIssues', () => {
  it('needs a title and a step with a short name', () => {
    expect(publishIssues(draft())).toEqual(['titleMissing', 'stepsMissing']);
    expect(publishIssues(draft({ title: '  ', steps: [step('s1', { title: '' })] }))).toEqual([
      'titleMissing',
      'stepTitleMissing',
    ]);
    expect(publishIssues(draft({ title: 'Борщ', steps: [step('s1')] }))).toEqual([]);
  });
});

describe('trackForPlace', () => {
  it('reuses the track of a place and adds a new one otherwise', () => {
    const first = trackForPlace([], 'pot', 'Каструля');
    const again = trackForPlace(first.tracks, 'pot', 'Каструля');
    const pan = trackForPlace(again.tracks, 'pan', 'Сковорідка');

    expect(again.track).toBe(first.track);
    expect(pan.tracks.map(track => track.kind)).toEqual(['pot', 'pan']);
  });
});

describe('removing', () => {
  it('drops a removed step from every dependency', () => {
    const steps = removeStep([step('s1'), step('s2', { dependsOn: ['s1'] })], 's1');

    expect(steps).toEqual([step('s2')]);
  });

  it('unticks a removed ingredient in every step', () => {
    const next = removeIngredient(
      draft({
        ingredients: [{ ...emptyIngredient('i1'), name: 'Сіль' }],
        steps: [step('s1', { ingredientIds: ['i1'] })],
      }),
      'i1',
    );

    expect(next.ingredients).toEqual([]);
    expect(next.steps[0]?.ingredientIds).toEqual([]);
  });

  it('prunes tracks no step uses', () => {
    const { tracks } = trackForPlace(trackForPlace([], 'pot', 'К').tracks, 'pan', 'С');

    expect(pruneTracks(tracks, [step('s1')]).map(track => track.id)).toEqual(['track-pot']);
  });
});

describe('draftToRecipe', () => {
  it('builds a cookable recipe without empty rows or unused tracks', () => {
    const { tracks } = trackForPlace(trackForPlace([], 'pot', 'Каструля').tracks, 'pan', 'С');
    const recipe = draftToRecipe(
      draft({
        title: ' Борщ ',
        tracks,
        ingredients: [
          { ...emptyIngredient('i1'), name: 'Буряк', amount: 2, unit: 'pcs' },
          emptyIngredient('i2'),
        ],
        steps: [step('s1', { ingredientIds: ['i1', 'i2'], durationSec: 600, timerLabel: 'буряк' })],
      }),
      'u1',
    );

    expect(recipe).toMatchObject({ title: 'Борщ', authorId: 'u1', source: { type: 'manual' } });
    expect(recipe.ingredients.map(ingredient => ingredient.id)).toEqual(['i1']);
    expect(recipe.steps[0]?.ingredientIds).toEqual(['i1']);
    expect(recipe.tracks.map(track => track.id)).toEqual(['track-pot']);
    expect(validateRecipe(recipe)).toEqual([]);
  });

  it('round-trips through the editor', () => {
    const recipe = draftToRecipe(
      draft({
        title: 'Тост',
        tags: ['quick', 'breakfast'],
        steps: [step('s1')],
        tracks: trackForPlace([], 'pot', 'К').tracks,
      }),
      'u1',
    );

    expect(recipe.tags).toEqual(['quick', 'breakfast']);
    expect(draftToRecipe(recipeToDraft(recipe, { method: 'manual', now: 5 }), 'u1')).toEqual(
      recipe,
    );
  });
});
