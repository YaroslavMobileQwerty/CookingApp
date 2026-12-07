import { parseRecipe } from '~/domain/recipe/schema';
import { validateRecipe } from '~/domain/recipe/validate';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';

// Plan 1.1 · «Готово»: no reference recipe fails the checks.
describe('reference recipes', () => {
  it.each(REFERENCE_RECIPES.map(input => [(input as { id: string }).id, input]))(
    '%s parses and is cookable',
    (_id, input) => {
      const parsed = parseRecipe(input);
      if (!parsed.ok) throw new Error(parsed.error);
      expect(validateRecipe(parsed.recipe)).toEqual([]);
    },
  );

  it('step ids are unique across the whole set, so any three can share a session', () => {
    const ids = REFERENCE_RECIPES.flatMap(input =>
      (input as { steps: { id: string }[] }).steps.map(s => s.id),
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
});
