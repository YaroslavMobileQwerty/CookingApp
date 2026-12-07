import { parseIngredientLine } from '../ingredients';
import { cleanInline, decodeEntities } from '../wikitext';
import { buildProductIndex, queueNames, validateCatalog, type CatalogProduct } from '../products';

describe('parseIngredientLine', () => {
  it.each([
    ['800 g festkochende Kartoffeln', 'de', 800, 'g', 'festkochende Kartoffeln'],
    ['1/2 TL Kümmel', 'de', 0.5, 'tsp', 'Kümmel'],
    ['2 EL Butterschmalz', 'de', 2, 'tbsp', 'Butterschmalz'],
    ['1 Prise Salz', 'de', 1, 'pinch', 'Salz'],
    ['2 Zwiebeln', 'de', 2, 'pcs', 'Zwiebeln'],
    ['eine Zitrone', 'de', 1, 'pcs', 'Zitrone'],
    ['1,5 l Wasser', 'de', 1.5, 'l', 'Wasser'],
    ['300 g (10 oz) carrots, sliced', 'en', 300, 'g', 'carrots, sliced'],
    ['1 1/2 cups flour', 'en', 1.5, 'cup', 'flour'],
    ['a pinch of salt', 'en', 1, 'pinch', 'salt'],
    ['½ tsp pepper', 'en', 0.5, 'tsp', 'pepper'],
    ['2 xícaras de arroz cozido', 'pt', 2, 'cup', 'arroz cozido'],
    ['3 colheres de sopa de farinha de trigo', 'pt', 3, 'tbsp', 'farinha de trigo'],
    ['1/2 kg de batata cozida', 'pt', 0.5, 'kg', 'batata cozida'],
    ['⅛ tsp cayenne pepper', 'en', 0.125, 'tsp', 'cayenne pepper'],
    ['A couple of spoonfuls chopped dill', 'en', 2, 'tbsp', 'chopped dill'],
    ['1 tbsp Salt (to taste)', 'en', 1, 'tbsp', 'Salt'],
  ] as const)('%s', (line, locale, amount, unit, name) => {
    expect(parseIngredientLine(line, locale)).toMatchObject({ amount, unit, name, doubts: [] });
  });

  it('«to taste» has no amount and no doubt', () => {
    expect(parseIngredientLine('Salz nach Geschmack', 'de')).toEqual({
      name: 'Salz',
      amount: null,
      unit: 'toTaste',
      optional: false,
      doubts: [],
    });
    expect(parseIngredientLine('sal a gosto', 'pt')).toMatchObject({
      name: 'sal',
      unit: 'toTaste',
    });
  });

  it('a line without an amount, a range and an imperial measure are doubts', () => {
    expect(parseIngredientLine('Petersilie', 'de').doubts).toEqual(['noAmount']);
    expect(parseIngredientLine('2–3 Knoblauchzehen', 'de')).toMatchObject({
      amount: 2,
      doubts: ['range'],
    });
    expect(parseIngredientLine('8 oz cheese', 'en')).toMatchObject({
      amount: 226.8,
      unit: 'g',
      doubts: ['converted'],
    });
  });

  it('marks optional ingredients', () => {
    expect(parseIngredientLine('1 tbsp capers (optional)', 'en')).toMatchObject({
      optional: true,
      name: 'capers',
    });
  });
});

const CATALOG: CatalogProduct[] = [
  {
    id: 'potato',
    department: 'vegetables',
    default_unit: 'g',
    names: {
      uk: { name: 'картопля', aliases: [] },
      en: { name: 'potato', aliases: [] },
      de: { name: 'Kartoffel', aliases: [] },
      pt: { name: 'batata', aliases: [] },
    },
  },
  {
    id: 'onion',
    department: 'vegetables',
    default_unit: 'pcs',
    names: {
      uk: { name: 'цибуля', aliases: [] },
      en: { name: 'onion', aliases: [] },
      de: { name: 'Zwiebel', aliases: [] },
      pt: { name: 'cebola', aliases: [] },
    },
  },
];

describe('products', () => {
  const index = buildProductIndex(CATALOG);

  it('meets plurals and names inside a longer line', () => {
    expect(index.match('Zwiebeln', 'de')).toEqual({ productId: 'onion', kind: 'exact' });
    expect(index.match('festkochende Kartoffeln', 'de')).toEqual({
      productId: 'potato',
      kind: 'partial',
    });
    expect(index.match('batata cozida', 'pt')).toEqual({ productId: 'potato', kind: 'partial' });
    expect(index.match('Quark', 'de')).toBeNull();
  });

  it('queues unknown names once per recipe, most needed first', () => {
    let queue = queueNames([], [{ locale: 'de', name: 'Quark' }], 'r1');
    queue = queueNames(queue, [{ locale: 'de', name: 'quark' }], 'r1');
    queue = queueNames(
      queue,
      [
        { locale: 'de', name: 'Quark' },
        { locale: 'de', name: 'Kümmel' },
      ],
      'r2',
    );
    expect(queue.map(entry => [entry.name, entry.count])).toEqual([
      ['Quark', 2],
      ['Kümmel', 1],
    ]);
  });

  it('a catalogue product needs a department and a name in every release language', () => {
    expect(validateCatalog(CATALOG)).toEqual([]);
    expect(
      validateCatalog([
        {
          id: 'Bad Id',
          department: '',
          default_unit: 'g',
          names: { en: { name: 'x', aliases: [] } },
        },
      ]),
    ).toEqual([
      'Bad Id: bad id',
      'Bad Id: no department',
      'Bad Id: no uk name',
      'Bad Id: no de name',
      'Bad Id: no pt name',
    ]);
  });
});

describe('spoon and cup words of Wikilivros, entities, Prise', () => {
  it.each([
    ['2 xícaras (chá) de farinha de trigo;', 2, 'cup', 'farinha de trigo'],
    ['1 xícara (de chá) de leite', 1, 'cup', 'leite'],
    ['2 colheres (sopa) de manteiga;', 2, 'tbsp', 'manteiga'],
    ['1 colher de (chá) de sal', 1, 'tsp', 'sal'],
    ['3 colheres de sopa de óleo', 3, 'tbsp', 'óleo'],
  ])('«%s»', (line, amount, unit, name) => {
    expect(parseIngredientLine(line, 'pt')).toMatchObject({ amount, unit, name });
  });

  it('reads HTML entities the wiki writes', () => {
    expect(parseIngredientLine('&frac12; cup sugar', 'en')).toMatchObject({
      amount: 0.5,
      unit: 'cup',
      name: 'sugar',
    });
    expect(decodeEntities('z.&#8239;B. Gouda &ndash; jung')).toBe('z. B. Gouda – jung');
  });

  it('«1 Pr Salz» is a pinch', () => {
    expect(parseIngredientLine('1 Pr Salz', 'de')).toMatchObject({
      amount: 1,
      unit: 'pinch',
      name: 'Salz',
    });
  });

  it('«1 grüne Paprikaschote» is one piece, not «1 gr üne»', () => {
    expect(parseIngredientLine('1 grüne Paprikaschote', 'de')).toMatchObject({
      amount: 1,
      unit: 'pcs',
      name: 'grüne Paprikaschote',
    });
    expect(parseIngredientLine('500 gr Mehl', 'de')).toMatchObject({ amount: 500, unit: 'g' });
  });
});

describe('templates that carry amounts', () => {
  it('keeps the source value and unit of convert, temperature and the Koch-Wiki degree shortcut', () => {
    expect(
      cleanInline('Preheat oven to {{convert|425|F|C}}. Grease an {{convert|8|in|cm|adj=on}} pan.'),
    ).toBe('Preheat oven to 425 °F. Grease an 8 in pan.');
    expect(
      cleanInline(
        'Roll {{convert|2.5|-|7.5|cm|in|abbr=on}} thick, ¾ cup ({{convert|185|ml|USoz|abbr=on}})',
      ),
    ).toBe('Roll 2.5–7.5 cm thick, ¾ cup (185 ml)');
    expect(
      cleanInline('Bake at {{#invoke:temperature|f|350}} ({{#invoke:temperature|c|175}})'),
    ).toBe('Bake at 350 °F (175 °C)');
    expect(
      cleanInline('Den Backofen auf {{G|200}} vorheizen, bei {{G|etwa 75}} ziehen lassen'),
    ).toBe('Den Backofen auf 200 °C vorheizen, bei etwa 75 °C ziehen lassen');
  });
});

describe('Wikibooks «ea.»', () => {
  it('reads «ea.» as pieces', () => {
    expect(parseIngredientLine('1 ea. (50 g) egg', 'en')).toEqual(
      expect.objectContaining({ amount: 1, unit: 'pcs', name: 'egg' }),
    );
  });
});
