import { parseProduct } from '~/domain/products/catalog';
import { parseRecipe } from '~/domain/recipe/schema';
import catalog from '~/shared/data/products/catalog.json';
import { REFERENCE_RECIPES } from '~/shared/data/referenceRecipes';

// The catalogue stand-in (plan 3.2): every row parses, ids are unique, and every product a
// reference recipe links to is in it, so C3 can offer it and C5 can match it.
describe('products catalogue', () => {
  const rows = catalog as unknown[];

  it('every row parses', () => {
    rows.forEach(row => expect(parseProduct(row)).not.toBeNull());
  });

  it('ids are unique', () => {
    const ids = rows.map(row => (row as { id: string }).id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('holds every product the reference recipes use', () => {
    const ids = new Set(rows.map(row => (row as { id: string }).id));
    const used = REFERENCE_RECIPES.flatMap(input => {
      const parsed = parseRecipe(input);
      if (!parsed.ok) throw new Error(parsed.error);
      return parsed.recipe.ingredients.flatMap(item => (item.productId ? [item.productId] : []));
    });
    expect(used.filter(id => !ids.has(id))).toEqual([]);
  });

  it('rejects a malformed row', () => {
    expect(parseProduct({ id: 'Bad Id', department: 'produce', tags: [], names: {} })).toBeNull();
    expect(
      parseProduct({
        id: 'x',
        department: 'nowhere',
        tags: [],
        names: { uk: 'х', en: 'x', de: 'x', pt: 'x' },
      }),
    ).toBeNull();
    expect(
      parseProduct({
        id: 'x',
        department: 'produce',
        tags: ['sparkly'],
        names: { uk: 'х', en: 'x', de: 'x', pt: 'x' },
      }),
    ).toBeNull();
  });
});
