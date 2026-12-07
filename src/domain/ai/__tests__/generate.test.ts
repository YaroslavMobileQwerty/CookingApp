import {
  canGenerate,
  chipServings,
  generateRequestSchema,
  generateTastes,
  MAX_GENERATE_PROMPT,
  toggleGenerateChip,
} from '~/domain/ai/generate';
import { mockGenerate } from '~/domain/ai/mockGenerate';
import { parseParallelizeResult } from '~/domain/ai/parallelize';
import { EMPTY_TASTES } from '~/domain/tastes/tastes';

describe('E6 request', () => {
  it('needs text or products', () => {
    expect(canGenerate('  ', [])).toBe(false);
    expect(canGenerate('', ['рис'])).toBe(true);
    expect(canGenerate('суп', [])).toBe(true);
  });

  it('accepts up to 300 characters', () => {
    const base = { locale: 'uk', chips: [], products: [] };
    expect(
      generateRequestSchema.safeParse({ ...base, prompt: 'а'.repeat(MAX_GENERATE_PROMPT) }).success,
    ).toBe(true);
    expect(
      generateRequestSchema.safeParse({ ...base, prompt: 'а'.repeat(MAX_GENERATE_PROMPT + 1) })
        .success,
    ).toBe(false);
  });

  it('keeps one chip per kind', () => {
    expect(toggleGenerateChip(['forOne', 'quick'], 'forFour')).toEqual(['quick', 'forFour']);
    expect(toggleGenerateChip(['italian'], 'asian')).toEqual(['asian']);
    expect(toggleGenerateChip(['quick'], 'quick')).toEqual([]);
    expect(chipServings(['forFour'])).toBe(4);
    expect(chipServings([])).toBe(2);
  });

  it('turns A3 tastes into limits; cuisines are not limits', () => {
    expect(
      generateTastes({
        ...EMPTY_TASTES,
        diet: ['vegan'],
        cuisines: ['italian'],
        avoided: ['mushrooms'],
        avoidedCustom: ['кріп'],
        allergens: ['nuts'],
      }),
    ).toEqual({
      diet: ['vegan'],
      avoid: ['mushrooms', 'кріп'],
      allergens: ['nuts'],
      equipment: [],
      burners: EMPTY_TASTES.burners,
    });
  });
});

describe('mockGenerate', () => {
  it('answers with a valid recipe on tracks', () => {
    const result = mockGenerate(
      { locale: 'en', prompt: '', chips: ['quick'], products: ['rice', 'chicken'] },
      { recipeId: 'r1', authorId: 'u1' },
    );

    expect(parseParallelizeResult(result).ok).toBe(true);
    expect(result.recipe.title).toBe('Rice, chicken');
    expect(result.recipe.tracks.length).toBeGreaterThan(1);
  });
});
