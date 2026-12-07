import {
  catalogVersion,
  parseProduct,
  productFromRow,
  productWords,
} from '~/domain/products/catalog';

const NAMES = [
  { locale: 'uk', name: 'Картопля', aliases: ['бульба', ' '] },
  { locale: 'en', name: 'Potatoes', aliases: [] },
  { locale: 'de', name: 'Kartoffeln', aliases: ['Erdäpfel'] },
  { locale: 'pt', name: 'Batata', aliases: [] },
];

// The server catalogue on the device (docs/02-architecture.md, «Довідник продуктів на пристрої»).
describe('productFromRow', () => {
  it('reads a product with its names, synonyms, department and tags', () => {
    expect(
      productFromRow({
        id: 'potato',
        department: 'produce',
        tags: [],
        defaultUnit: null,
        names: NAMES,
      }),
    ).toEqual({
      id: 'potato',
      department: 'produce',
      tags: [],
      names: { uk: 'Картопля', en: 'Potatoes', de: 'Kartoffeln', pt: 'Batata' },
      aliases: { uk: ['бульба'], de: ['Erdäpfel'] },
    });
  });

  it('files an unknown department under «Інше» and leaves out unknown tags', () => {
    const product = productFromRow({
      id: 'pork-belly',
      department: 'butcher',
      tags: ['meat', 'pork', 'sparkly'],
      defaultUnit: 'bunch',
      names: NAMES,
    });
    expect(product?.department).toBe('other');
    expect(product?.tags).toEqual(['meat', 'pork']);
    expect(product?.defaultUnit).toBeUndefined();
  });

  // Т80: the unit a tap on the product's suggestion in E3 puts in.
  it('reads the default unit', () => {
    expect(
      productFromRow({
        id: 'potato',
        department: 'produce',
        tags: [],
        defaultUnit: 'g',
        names: NAMES,
      })?.defaultUnit,
    ).toBe('g');
  });

  it('borrows the first name it has for a language without one', () => {
    const product = productFromRow({
      id: 'kvass',
      department: 'drinks',
      tags: [],
      defaultUnit: 'ml',
      names: [
        { locale: 'en', name: 'Kvass', aliases: [] },
        { locale: 'uk', name: ' ', aliases: [] },
        { locale: 'xx', name: 'Nope', aliases: [] },
      ],
    });
    expect(product?.names).toEqual({ uk: 'Kvass', en: 'Kvass', de: 'Kvass', pt: 'Kvass' });
    expect(product?.aliases).toBeUndefined();
  });

  it('rejects a malformed id or a product without any name', () => {
    expect(
      productFromRow({
        id: 'Bad Id',
        department: 'produce',
        tags: [],
        defaultUnit: null,
        names: NAMES,
      }),
    ).toBe(null);
    expect(
      productFromRow({
        id: 'empty',
        department: 'produce',
        tags: [],
        defaultUnit: null,
        names: [],
      }),
    ).toBe(null);
  });
});

describe('parseProduct with synonyms', () => {
  const base = {
    id: 'potato',
    department: 'produce',
    tags: [],
    names: { uk: 'Картопля', en: 'Potatoes', de: 'Kartoffeln', pt: 'Batata' },
  };

  it('keeps synonyms per language', () => {
    expect(parseProduct({ ...base, aliases: { uk: ['бульба'] } })?.aliases).toEqual({
      uk: ['бульба'],
    });
  });

  it('keeps a known default unit and rejects an unknown one', () => {
    expect(parseProduct({ ...base, defaultUnit: 'g' })?.defaultUnit).toBe('g');
    expect(parseProduct(base)?.defaultUnit).toBeUndefined();
    expect(parseProduct({ ...base, defaultUnit: 'bunch' })).toBeNull();
  });

  it('rejects synonyms that are not lists of words', () => {
    expect(parseProduct({ ...base, aliases: { uk: 'бульба' } })).toBeNull();
    expect(parseProduct({ ...base, aliases: ['бульба'] })).toBeNull();
  });
});

describe('productWords', () => {
  it('gives the name first, then the synonyms of that language', () => {
    const product = productFromRow({
      id: 'potato',
      department: 'produce',
      tags: [],
      defaultUnit: null,
      names: NAMES,
    });
    if (!product) throw new Error('unreadable');
    expect(productWords(product, 'uk')).toEqual(['Картопля', 'бульба']);
    expect(productWords(product, 'en')).toEqual(['Potatoes']);
  });
});

describe('catalogVersion', () => {
  it('changes with the number of products and the latest change', () => {
    expect(catalogVersion(0, null)).toBe('0:');
    expect(catalogVersion(3, '2026-12-13T10:00:00Z')).not.toBe(
      catalogVersion(3, '2026-12-13T10:00:01Z'),
    );
    expect(catalogVersion(3, '2026-12-13T10:00:00Z')).not.toBe(
      catalogVersion(4, '2026-12-13T10:00:00Z'),
    );
  });
});
