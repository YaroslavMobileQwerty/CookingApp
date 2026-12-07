import { emptyDraft, linkIngredient, renameIngredient } from '~/domain/recipe/draft';

const draft = {
  ...emptyDraft({ id: 'd1', method: 'manual', now: 1, visibility: 'public', locale: 'uk' }),
  ingredients: [
    {
      id: 'i1',
      name: 'Цибуля',
      productId: 'onion',
      amount: 1,
      unit: 'pcs' as const,
      optional: false,
    },
    { id: 'i2', name: 'Сіль', amount: null, unit: 'toTaste' as const, optional: false },
  ],
};

// E3 «Поле назви»: a suggestion links a product; a name typed by hand is the author's own.
describe('linking an ingredient to the catalogue', () => {
  it('a suggestion without a typical unit sets the name and link and keeps the unit', () => {
    const next = linkIngredient(draft, 'i2', { id: 'salt', name: 'Сіль кухонна' });
    expect(next.ingredients[1]).toEqual({
      id: 'i2',
      name: 'Сіль кухонна',
      productId: 'salt',
      amount: null,
      unit: 'toTaste',
      optional: false,
    });
  });

  // Т80: the catalogue's typical unit replaces the row's; the amount stays.
  it("a suggestion sets the product's typical unit and keeps the amount", () => {
    const next = linkIngredient(draft, 'i1', { id: 'garlic', name: 'Часник', defaultUnit: 'g' });
    expect(next.ingredients[0]).toEqual({
      id: 'i1',
      name: 'Часник',
      productId: 'garlic',
      amount: 1,
      unit: 'g',
      optional: false,
    });
    expect(next.ingredients[1]).toBe(draft.ingredients[1]);
  });

  it('a typical unit «за смаком» clears the amount', () => {
    const next = linkIngredient(draft, 'i1', { id: 'salt', name: 'Сіль', defaultUnit: 'toTaste' });
    expect(next.ingredients[0]).toMatchObject({ unit: 'toTaste', amount: null });
  });

  it('typing drops the link and leaves other rows alone', () => {
    const next = renameIngredient(draft, 'i1', 'Цибуля ялтинська');
    expect(next.ingredients[0]).toEqual({
      id: 'i1',
      name: 'Цибуля ялтинська',
      amount: 1,
      unit: 'pcs',
      optional: false,
    });
    expect(next.ingredients[1]).toBe(draft.ingredients[1]);
  });
});
