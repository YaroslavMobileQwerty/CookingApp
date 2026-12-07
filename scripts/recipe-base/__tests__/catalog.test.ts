import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PRODUCT_TAGS } from '~/domain/products/catalog';
import { UNITS } from '~/domain/units/types';

import { createBaseStore } from '../load';
import { type CatalogProduct, validateCatalog } from '../products';
import { mergeCatalog } from '../session';

const root = join(__dirname, '..', '..', '..');
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const catalog = readJson<CatalogProduct[]>(join(root, 'scripts/recipe-base/catalog/products.json'));

const product = (id: string, tags?: string[]): CatalogProduct => ({
  id,
  department: 'produce',
  default_unit: 'g',
  names: {
    uk: { name: id, aliases: [] },
    en: { name: id, aliases: [] },
    de: { name: id, aliases: [] },
    pt: { name: id, aliases: [] },
  },
  ...(tags ? { tags } : {}),
});

describe('products catalogue', () => {
  it('passes its own check', () => {
    expect(validateCatalog(catalog)).toEqual([]);
  });

  // Т83: a Supabase build reads only the server catalogue, so every id the app ships with must be
  // there: the stand-in catalogue and the reference recipes.
  it('has every product id the app bundles, with the same tags and default unit', () => {
    const byId = new Map(catalog.map(item => [item.id, item]));
    const standIn = readJson<{ id: string; tags: string[]; defaultUnit: string }[]>(
      join(root, 'src/shared/data/products/catalog.json'),
    );
    standIn.forEach(item => {
      expect([...(byId.get(item.id)?.tags ?? ['missing'])].sort()).toEqual([...item.tags].sort());
      expect(byId.get(item.id)?.default_unit).toBe(item.defaultUnit);
    });
    const dir = join(root, 'src/shared/data/referenceRecipes');
    const used = readdirSync(dir)
      .filter(name => name.endsWith('.json'))
      .flatMap(name =>
        readJson<{ ingredients: { productId?: string }[] }>(join(dir, name)).ingredients.flatMap(
          item => (item.productId ? [item.productId] : []),
        ),
      );
    expect(used.filter(id => !byId.has(id))).toEqual([]);
  });

  it('refuses a tag outside the app vocabulary and merges tags of a known product', () => {
    expect(validateCatalog([product('x', ['meat', 'spicy'])])).toEqual(['x: unknown tag «spicy»']);
    const merged = mergeCatalog([product('bacon', ['meat'])], [product('bacon', ['pork'])]);
    expect(merged.catalog[0]!.tags).toEqual(['meat', 'pork']);
    expect(PRODUCT_TAGS).toContain('pork');
  });

  // Т80: a tap on a suggestion in E3 puts in the product's unit, so every product has one the
  // editor offers.
  it('refuses a product without a default unit or with one the editor does not offer', () => {
    catalog.forEach(item => expect(UNITS).toContain(item.default_unit));
    const drafted: CatalogProduct[] = JSON.parse(
      JSON.stringify([
        { ...product('x'), default_unit: undefined },
        { ...product('y'), default_unit: 'bunch' },
      ]),
    );
    expect(validateCatalog(drafted)).toEqual(['x: no default unit', 'y: unknown unit «bunch»']);
  });

  it('writes tags and the default unit with each product row', async () => {
    const upsert = jest.fn(async () => undefined);
    await createBaseStore({ upsert, deleteWhere: jest.fn() }).saveProducts([
      { ...product('egg', ['egg']), default_unit: 'pcs' },
      { ...product('salt'), default_unit: 'pinch' },
    ]);
    expect(upsert).toHaveBeenCalledWith(
      'products',
      [
        { id: 'egg', department: 'produce', default_unit: 'pcs', tags: ['egg'] },
        { id: 'salt', department: 'produce', default_unit: 'pinch', tags: [] },
      ],
      'id',
    );
  });
});
