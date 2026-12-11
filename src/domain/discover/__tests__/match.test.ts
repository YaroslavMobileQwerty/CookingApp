import {
  type DiscoverQuery,
  frequentProducts,
  matchRecipe,
  matchRecipes,
  sortMatches,
} from '~/domain/discover/match';
import type { Product } from '~/domain/products/catalog';
import type { Ingredient, Recipe, Step, TrackKind } from '~/domain/recipe/types';

const product = (id: string, uk: string, tags: Product['tags'] = []): Product => ({
  id,
  department: 'other',
  tags,
  names: { uk, en: id, de: id, pt: id },
});

const CATALOGUE = new Map(
  [
    product('egg', 'Яйця', ['egg']),
    product('tomato', 'Помідори'),
    product('onion', 'Цибуля'),
    product('salt', 'Сіль'),
    product('pork', 'Свинина', ['meat', 'pork']),
    product('champignons', 'Печериці', ['mushroom']),
    product('flour', 'Борошно', ['gluten']),
    product('dill', 'Кріп'),
  ].map(item => [item.id, item]),
);
const catalogue = (id: string) => CATALOGUE.get(id);

const item = (
  id: string,
  productId: string | undefined,
  name: string,
  optional = false,
): Ingredient => ({
  id,
  ...(productId ? { productId } : {}),
  name,
  amount: 1,
  unit: 'pcs',
  optional,
});

const step = (id: string, minutes: number, process: Step['process'] = 'boil'): Step => ({
  id,
  trackId: 't1',
  title: id,
  text: id,
  process,
  durationSec: minutes * 60,
  timerLabel: id,
  attention: 'passive',
  dependsOn: [],
  ingredientIds: [],
});

const recipe = (
  id: string,
  ingredients: Ingredient[],
  options: { minutes?: number; tags?: string[]; kind?: TrackKind; cuisine?: string } = {},
): Recipe => ({
  id,
  authorId: 'base',
  title: id,
  description: '',
  servings: 2,
  tags: options.tags ?? [],
  ...(options.cuisine ? { cuisine: options.cuisine } : {}),
  visibility: 'public',
  locale: 'uk',
  source: { type: 'manual' },
  ingredients,
  tracks: [{ id: 't1', kind: options.kind ?? 'pan', label: 'Сковорідка' }],
  steps: [step('s1', options.minutes ?? 20, options.kind === 'oven' ? 'bake' : 'fry')],
});

const OMELETTE = recipe(
  'omelette',
  [
    item('i1', 'egg', 'Яйця'),
    item('i2', 'tomato', 'Помідори'),
    item('i3', 'salt', 'Сіль'),
    item('i4', 'dill', 'Кріп', true),
  ],
  { minutes: 10, tags: ['quick'], cuisine: 'italian' },
);
const PORK_STEW = recipe(
  'pork-stew',
  [item('i1', 'pork', 'Свинина'), item('i2', 'onion', 'Цибуля'), item('i3', 'tomato', 'Помідори')],
  { minutes: 90, tags: ['hearty'], kind: 'oven' },
);
const MUSHROOM_PIE = recipe(
  'mushroom-pie',
  [
    item('i1', 'champignons', 'Печериці'),
    item('i2', 'flour', 'Борошно'),
    item('i3', 'egg', 'Яйце'),
  ],
  { minutes: 40, kind: 'oven' },
);
const SALAD = recipe('salad', [item('i1', 'tomato', 'Помідори'), item('i2', undefined, 'цибуля')], {
  minutes: 5,
  tags: ['light', 'salad'],
});

const query = (overrides: Partial<DiscoverQuery> = {}): DiscoverQuery => ({
  products: [],
  pantry: ['salt'],
  dishTypes: [],
  moods: [],
  cuisines: [],
  difficulties: [],
  negative: [],
  timeLimitMin: 60,
  ...overrides,
});

describe('discover match', () => {
  it('lists what is missing, once per product, and leaves optional ones out', () => {
    const match = matchRecipe(OMELETTE, query({ products: ['egg'] }), catalogue);
    expect(match?.missing).toEqual([{ key: 'p:tomato', name: 'Помідори' }]);
    expect(match?.missingIngredientIds).toEqual(['i2']);
    // Eggs and salt of three required: one missing.
    expect(match?.score).toBeCloseTo(2 / 3);
    expect(match?.usedCount).toBe(1);
  });

  it('counts the pantry as at home', () => {
    const match = matchRecipe(OMELETTE, query({ products: ['egg', 'tomato'] }), catalogue);
    expect(match?.missing).toEqual([]);
    expect(match?.score).toBe(1);
  });

  it('matches an ingredient without a catalogue link by the name of a product at home', () => {
    const match = matchRecipe(SALAD, query({ products: ['tomato', 'onion'] }), catalogue);
    expect(match?.missing).toEqual([]);
    const lacking = matchRecipe(SALAD, query({ products: ['tomato'] }), catalogue);
    expect(lacking?.missing).toEqual([{ key: 'n:цибуля', name: 'цибуля' }]);
  });

  it('drops recipes that use none of the ticked products', () => {
    expect(matchRecipe(PORK_STEW, query({ products: ['egg'] }), catalogue)).toBeNull();
    // Without ticked products every recipe takes part.
    expect(matchRecipe(PORK_STEW, query(), catalogue)).not.toBeNull();
  });

  it('keeps to the time limit, and 60 means no limit', () => {
    const all = [OMELETTE, PORK_STEW, MUSHROOM_PIE, SALAD];
    expect(matchRecipes(all, query({ timeLimitMin: 15 }), catalogue).map(m => m.recipe.id)).toEqual(
      ['omelette', 'salad'],
    );
    expect(matchRecipes(all, query({ timeLimitMin: 60 }), catalogue)).toHaveLength(4);
  });

  it('applies restrictions as filters', () => {
    const all = [OMELETTE, PORK_STEW, MUSHROOM_PIE, SALAD];
    const ids = (negative: DiscoverQuery['negative']) =>
      matchRecipes(all, query({ negative }), catalogue).map(m => m.recipe.id);
    expect(ids(['noMeat'])).toEqual(['omelette', 'mushroom-pie', 'salad']);
    expect(ids(['noOven'])).toEqual(['omelette', 'salad']);
    expect(ids(['avoid:mushrooms'])).toEqual(['omelette', 'pork-stew', 'salad']);
    expect(ids(['allergen:eggs', 'allergen:gluten'])).toEqual(['pork-stew', 'salad']);
    expect(ids(['vegan'])).toEqual(['salad']);
    expect(ids(['custom:Цибул'])).toEqual(['omelette', 'mushroom-pie']);
  });

  it('keeps a recipe that fits any of the wished moods', () => {
    const all = [OMELETTE, PORK_STEW, MUSHROOM_PIE, SALAD];
    const ids = (moods: DiscoverQuery['moods']) =>
      matchRecipes(all, query({ moods }), catalogue).map(m => m.recipe.id);
    expect(ids(['hearty', 'light'])).toEqual(['pork-stew', 'salad']);
    expect(ids(['baked'])).toEqual(['pork-stew', 'mushroom-pie']);
    // A recipe under 30 minutes counts as quick even without the tag.
    expect(ids(['quick'])).toEqual(['omelette', 'salad']);
  });

  // C3 «Чого хочеться»: «або» inside a group, «і» between groups (припущення).
  it('needs one choice of every group it was given', () => {
    const all = [OMELETTE, PORK_STEW, MUSHROOM_PIE, SALAD];
    const ids = (overrides: Partial<DiscoverQuery>) =>
      matchRecipes(all, query(overrides), catalogue).map(m => m.recipe.id);
    expect(ids({ dishTypes: ['dessert'] })).toEqual([]);
    expect(ids({ dishTypes: ['salad', 'soup'] })).toEqual(['salad']);
    expect(ids({ dishTypes: ['salad'], moods: ['hearty'] })).toEqual([]);
    expect(ids({ cuisines: ['italian'] })).toEqual(['omelette']);
    expect(ids({ difficulties: ['hard'] })).toEqual([]);
  });

  it('sorts by match or by time', () => {
    const matches = matchRecipes(
      [OMELETTE, PORK_STEW, SALAD],
      query({ products: ['tomato', 'egg'] }),
      catalogue,
    );
    expect(sortMatches(matches, 'match').map(m => m.recipe.id)).toEqual([
      'omelette',
      'salad',
      'pork-stew',
    ]);
    expect(sortMatches(matches, 'time').map(m => m.recipe.id)).toEqual([
      'salad',
      'omelette',
      'pork-stew',
    ]);
  });

  it('puts the products most recipes use first', () => {
    expect(frequentProducts([OMELETTE, PORK_STEW, MUSHROOM_PIE, SALAD], 2)).toEqual([
      'tomato',
      'egg',
    ]);
  });
});
