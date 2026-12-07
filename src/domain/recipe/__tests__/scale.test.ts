import { clampServings, scaleIngredients } from '~/domain/recipe/scale';

import { recipe, step } from './fixtures';

describe('scaleIngredients', () => {
  const base = recipe('r', [step('a')], {
    servings: 2,
    ingredients: [
      { id: 'egg', name: 'Яйця', amount: 3, unit: 'pcs', optional: false },
      { id: 'salt', name: 'Сіль', amount: null, unit: 'toTaste', optional: false },
      { id: 'milk', name: 'Молоко', amount: 100, unit: 'ml', optional: false },
    ],
  });

  it('scales amounts to the chosen servings and keeps «за смаком»', () => {
    expect(scaleIngredients(base, 3).map(i => i.amount)).toEqual([4.5, null, 150]);
  });

  it('rounds a pinch to a whole one, never below one', () => {
    const salted = recipe('r', [step('a')], {
      servings: 2,
      ingredients: [{ id: 'salt', name: 'Сіль', amount: 1, unit: 'pinch', optional: false }],
    });

    expect(scaleIngredients(salted, 3)[0]?.amount).toBe(2);
    expect(scaleIngredients(salted, 1)[0]?.amount).toBe(1);
    expect(scaleIngredients(salted, 8)[0]?.amount).toBe(4);
  });

  it('F1 · keeps servings between 1 and 24', () => {
    expect(clampServings(0)).toBe(1);
    expect(clampServings(30)).toBe(24);
    expect(scaleIngredients(base, 100).map(i => i.amount)).toEqual([36, null, 1200]);
  });
});
