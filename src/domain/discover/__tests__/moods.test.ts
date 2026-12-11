import {
  chipCode,
  cuisineCode,
  difficultyCode,
  DISCOVER_DISH_TYPES,
  dishTypeCode,
  fitsDishType,
  negativeChipsFor,
  negativeFromTastes,
  type RecipeFacts,
} from '~/domain/discover/moods';
import type { Recipe } from '~/domain/recipe/types';
import { EMPTY_TASTES } from '~/domain/tastes/tastes';

describe('discover moods', () => {
  it('turns A3 tastes into restrictions that are on from the start', () => {
    expect(
      negativeFromTastes({
        ...EMPTY_TASTES,
        diet: ['vegetarian', 'halal'],
        avoided: ['mushrooms'],
        allergens: ['gluten'],
        avoidedCustom: ['Кінза'],
        equipment: ['multicooker'],
      }),
    ).toEqual(['noMeat', 'noPork', 'noOven', 'avoid:mushrooms', 'allergen:gluten', 'custom:Кінза']);
  });

  it('asks nothing of a person who answered nothing', () => {
    expect(negativeFromTastes(EMPTY_TASTES)).toEqual([]);
  });

  it('shows the three base chips first and the A3 ones after', () => {
    expect(negativeChipsFor(['noMeat', 'avoid:olives'])).toEqual([
      'noMeat',
      'notSpicy',
      'noOven',
      'avoid:olives',
    ]);
  });

  it('never sends the words a person typed', () => {
    expect(chipCode('custom:Кінза')).toBe('custom');
    expect(chipCode('avoid:mushrooms')).toBe('avoid_mushrooms');
  });

  // docs/07: `chip` of `discover_mood_toggled` for the «Чого хочеться» groups.
  it('codes the positive choices for analytics', () => {
    expect(dishTypeCode('dessert')).toBe('tag_dessert');
    expect(cuisineCode('italian')).toBe('cuisine_italian');
    expect(difficultyCode('easy')).toBe('difficulty_easy');
  });

  // C3 «Чого хочеться» · «Тип страви»: twelve tiles, in the order of the canvas.
  it('offers the twelve dish types of the canvas', () => {
    expect(DISCOVER_DISH_TYPES).toEqual([
      'breakfast',
      'lunch',
      'dinner',
      'soup',
      'main',
      'salad',
      'side',
      'snack',
      'baking',
      'dessert',
      'bread',
      'sauce',
    ]);
  });

  const facts = (tags: string[]): RecipeFacts => ({
    recipe: { tags } as unknown as Recipe,
    totalSec: 600,
    productTags: new Set(),
  });

  it('matches a dish type by the recipe tag', () => {
    expect(fitsDishType('soup', facts(['soup']))).toBe(true);
    expect(fitsDishType('soup', facts(['salad']))).toBe(false);
  });
});
