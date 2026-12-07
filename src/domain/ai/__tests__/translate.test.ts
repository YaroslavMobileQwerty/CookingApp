import { canTranslate, parseTranslateResult, translateRequestSchema } from '~/domain/ai/translate';
import { parseRecipe } from '~/domain/recipe/schema';
import { copyTranslation } from '~/domain/recipe/translation';
import type { Recipe } from '~/domain/recipe/types';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';

const recipe = (): Recipe => {
  const parsed = parseRecipe(REFERENCE_RECIPES[0]);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.recipe;
};

describe('D1 «Перекласти»', () => {
  it('shows only on a user recipe in another language', () => {
    expect(canTranslate({ locale: 'uk' }, 'en', false)).toBe(true);
    expect(canTranslate({ locale: 'uk' }, 'uk', false)).toBe(false);
    expect(canTranslate({ locale: 'uk' }, 'en', true)).toBe(false);
  });

  it('refuses a request into the recipe language', () => {
    const own = recipe();
    expect(translateRequestSchema.safeParse({ recipe: own, target: own.locale }).success).toBe(
      false,
    );
  });

  it('accepts a full translation and rejects one with a changed number or language', () => {
    const own = recipe();
    const request = { recipe: own, target: 'de' as const };
    const words = copyTranslation(own, 'de');
    expect(parseTranslateResult(words, request).ok).toBe(true);
    expect(parseTranslateResult({ ...words, locale: 'pt' }, request).ok).toBe(false);

    const numbered = own.steps.find(step => /\d/.test(step.text));
    if (!numbered) return;
    const changed = {
      ...words,
      steps: {
        ...words.steps,
        [numbered.id]: { ...words.steps[numbered.id], title: 'x', text: 'no numbers' },
      },
    };
    expect(parseTranslateResult(changed, request)).toMatchObject({ ok: false });
  });
});
