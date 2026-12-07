import { chipCode, negativeChipsFor, negativeFromTastes } from '~/domain/discover/moods';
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
    expect(chipCode('quick')).toBe('quick');
  });
});
