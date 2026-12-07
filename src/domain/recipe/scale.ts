import type { Ingredient, Recipe } from './types';

// F1 · порції: from 1 to 24 (docs/06-interactions/F-cooking.md).
export const MIN_SERVINGS = 1;
export const MAX_SERVINGS = 24;

export const clampServings = (servings: number): number =>
  Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, Math.round(servings)));

// Pieces stay whole when they can (half an egg is still shown as 0.5): amounts are rounded to
// two decimals, and units without an amount («до смаку») stay as they are. A pinch is never split:
// it rounds to a whole one, at least one (decision of 06.12.2026).
const scaleAmount = (ingredient: Ingredient, factor: number): number | null => {
  const { amount, unit } = ingredient;
  if (amount === null) return null;
  if (unit === 'pinch') return Math.max(1, Math.round(amount * factor));
  return Math.round(amount * factor * 100) / 100;
};

export const scaleIngredients = (recipe: Recipe, servings: number): Ingredient[] => {
  const factor = clampServings(servings) / recipe.servings;
  return recipe.ingredients.map(ingredient => ({
    ...ingredient,
    amount: scaleAmount(ingredient, factor),
  }));
};
