import {
  addCustomAvoided,
  changedQuestions,
  clampBurners,
  EMPTY_TASTES,
  selectedCount,
  toggleOption,
  unitsForRegion,
} from '~/domain/tastes/tastes';

describe('tastes', () => {
  it('toggles an option in and out of a selection', () => {
    expect(toggleOption(['vegan'], 'halal')).toEqual(['vegan', 'halal']);
    expect(toggleOption(['vegan', 'halal'], 'vegan')).toEqual(['halal']);
  });

  it('keeps burners between 1 and 6', () => {
    expect(clampBurners(0)).toBe(1);
    expect(clampBurners(4)).toBe(4);
    expect(clampBurners(9)).toBe(6);
  });

  it('defaults to imperial units only in the US', () => {
    expect(unitsForRegion('us')).toBe('imperial');
    expect(unitsForRegion('uk')).toBe('metric');
    expect(unitsForRegion('metric')).toBe('metric');
    expect(unitsForRegion(null)).toBe('metric');
  });

  it('counts the choices on each question page', () => {
    const tastes = {
      ...EMPTY_TASTES,
      diet: ['vegan' as const],
      cuisines: ['italian' as const],
      avoided: ['liver' as const],
      avoidedCustom: ['кріп'],
      allergens: ['nuts' as const],
      equipment: ['oven' as const, 'grill' as const],
    };

    expect(selectedCount(tastes, 'diet')).toBe(1);
    expect(selectedCount(tastes, 'cuisines')).toBe(4);
    expect(selectedCount(tastes, 'equipment')).toBe(2);
    expect(selectedCount(tastes, 'units')).toBe(1);
  });

  it('adds a typed product once, trimmed', () => {
    expect(addCustomAvoided([], '  кріп  ')).toEqual(['кріп']);
    expect(addCustomAvoided(['Кріп'], 'кріп')).toEqual(['Кріп']);
    expect(addCustomAvoided(['кріп'], '   ')).toEqual(['кріп']);
  });

  it('names the questions whose answers changed, ignoring the order of choices', () => {
    const before = { ...EMPTY_TASTES, diet: ['vegan', 'halal'] as const };
    const reordered = { ...before, diet: ['halal', 'vegan'] as const };

    expect(
      changedQuestions(
        { ...before, diet: [...before.diet] },
        { ...reordered, diet: [...reordered.diet] },
      ),
    ).toEqual([]);
    expect(
      changedQuestions(EMPTY_TASTES, {
        ...EMPTY_TASTES,
        allergens: ['nuts'],
        burners: 2,
        units: 'imperial',
      }),
    ).toEqual(['cuisines', 'equipment', 'units']);
  });
});
