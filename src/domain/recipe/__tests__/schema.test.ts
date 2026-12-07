import { parseRecipe } from '~/domain/recipe/schema';

import { recipe, step } from './fixtures';

describe('parseRecipe', () => {
  it('returns the recipe when it matches the schema', () => {
    const input = recipe('r', [step('a')]);
    expect(parseRecipe(input)).toEqual({ ok: true, recipe: input });
  });

  it('rejects a recipe without steps or with a wrong unit', () => {
    expect(parseRecipe(recipe('r', [])).ok).toBe(false);
    const wrongUnit = recipe('r', [step('a')], {
      ingredients: [{ id: 'i', name: 'x', amount: 1, unit: 'bucket' as 'g', optional: false }],
    });
    expect(parseRecipe(wrongUnit).ok).toBe(false);
  });

  it('rejects anything that is not an object', () => {
    expect(parseRecipe('recipe').ok).toBe(false);
  });
});
