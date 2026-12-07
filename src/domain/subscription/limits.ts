import type { CookingSession } from '~/domain/cooking/types';
import type { ShoppingItem } from '~/domain/shopping/types';

// What the free plan allows (docs/06-interactions/J-system.md, J1 «Що дає підписка»). The numbers
// come from the server (`plan_limits`); these are the decided values from
// docs/05-open-questions.md, question 6, used until the server answers and offline.

export interface PlanLimits {
  // Cookings for the whole life of the install.
  freeCookings: number;
  bookRecipes: number;
  // Recipes whose products may sit in the shopping list at once.
  shoppingRecipes: number;
}

export const DEFAULT_PLAN_LIMITS: PlanLimits = {
  freeCookings: 2,
  bookRecipes: 10,
  shoppingRecipes: 1,
};

// A session counts as a cooking once a timer was started in it or half of its steps are past
// (done or skipped). Before that it can be closed without spending a free cooking.
export const isCookingCounted = (session: CookingSession): boolean => {
  const states = session.order.map(stepId => session.steps[stepId]).filter(state => !!state);
  if (states.some(state => state.endsAt !== undefined)) return true;
  const past = states.filter(state => state.status === 'done' || state.status === 'skipped');
  return states.length > 0 && past.length * 2 >= states.length;
};

// F1 «Поїхали» without a subscription.
export const canStartCooking = (countedCookings: number, limits: PlanLimits): boolean =>
  countedCookings < limits.freeCookings;

// Saving or creating `adding` more recipes in a book of `bookSize`.
export const canGrowBook = (bookSize: number, limits: PlanLimits, adding = 1): boolean =>
  bookSize + adding <= limits.bookRecipes;

// The recipes the list still holds products from: bought rows no longer count (assumption,
// J-system.md).
export const recipesInList = (items: readonly ShoppingItem[]): Set<string> =>
  new Set(
    items
      .filter(item => !item.checked)
      .flatMap(item => item.sources.map(source => source.recipeId)),
  );

// Adding the products of `recipeIds` to the list: a recipe already in it costs nothing.
export const canAddToShopping = (
  items: readonly ShoppingItem[],
  recipeIds: readonly string[],
  limits: PlanLimits,
): boolean => {
  const recipes = recipesInList(items);
  recipeIds.forEach(id => recipes.add(id));
  return recipes.size <= limits.shoppingRecipes;
};
