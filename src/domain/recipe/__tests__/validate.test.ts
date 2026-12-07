import { isCookable, validateRecipe } from '~/domain/recipe/validate';

import { recipe, step, timerStep } from './fixtures';

describe('validateRecipe', () => {
  it('accepts a well-formed graph', () => {
    const valid = recipe('r', [step('a'), timerStep('b', 60, { dependsOn: ['a'] })]);
    expect(validateRecipe(valid)).toEqual([]);
    expect(isCookable(valid)).toBe(true);
  });

  it('finds cycles, including steps waiting on them', () => {
    const cyclic = recipe('r', [
      step('a', { dependsOn: ['b'] }),
      step('b', { dependsOn: ['a'] }),
      step('c', { dependsOn: ['b'] }),
      step('d'),
    ]);
    expect(validateRecipe(cyclic)).toEqual([{ kind: 'cycle', stepIds: ['a', 'b', 'c'] }]);
  });

  it('finds unknown tracks, dependencies and ingredients', () => {
    const broken = recipe('r', [
      step('a', { trackId: 'nope', dependsOn: ['ghost'], ingredientIds: ['i9'] }),
    ]);
    expect(validateRecipe(broken)).toEqual([
      { kind: 'unknownTrack', stepId: 'a', trackId: 'nope' },
      { kind: 'unknownDependency', stepId: 'a', dependsOn: 'ghost' },
      { kind: 'unknownIngredient', stepId: 'a', ingredientId: 'i9' },
    ]);
  });

  it('wants a timer label on every step with a duration', () => {
    const unlabeled = recipe('r', [step('a', { durationSec: 30 })]);
    expect(validateRecipe(unlabeled)).toEqual([{ kind: 'timerWithoutLabel', stepId: 'a' }]);
  });

  it('finds duplicate ids across steps, tracks and ingredients', () => {
    const duplicated = recipe('r', [step('t1'), step('a'), step('a')]);
    expect(validateRecipe(duplicated)).toEqual([
      { kind: 'duplicateId', id: 'a' },
      { kind: 'duplicateId', id: 't1' },
    ]);
  });
});
