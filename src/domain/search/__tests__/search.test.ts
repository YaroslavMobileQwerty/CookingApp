import { recipe, step, timerStep } from '~/domain/recipe/__tests__/fixtures';
import type { Product } from '~/domain/products/catalog';
import {
  activeCount,
  activeFilters,
  applyCategory,
  emptyFilters,
  filterGroups,
  removeFilter,
  resetFilters,
  toServerFilters,
} from '~/domain/search/filters';
import { fitsFilters, productSuggestions, searchOnDevice } from '~/domain/search/match';

const product = (id: string, uk: string, tags: Product['tags'] = []): Product => ({
  id,
  department: 'other',
  tags,
  names: { uk, en: id, de: id, pt: id },
});

const PRODUCTS = [
  product('egg', 'Яйце', ['egg']),
  product('chicken', 'Курка', ['meat']),
  product('pork', 'Свинина', ['meat', 'pork']),
  product('dill', 'Кріп'),
];
const catalogue = (id: string) => PRODUCTS.find(item => item.id === id);

const omelette = recipe('omelette', [timerStep('fry', 600, { process: 'fry', trackId: 't2' })], {
  title: 'Омлет зі шпинатом',
  tags: ['breakfast', 'vegetarian'],
  difficulty: 'easy',
  ingredients: [
    { id: 'i1', productId: 'egg', name: 'Яйця', amount: 3, unit: 'pcs', optional: false },
    { id: 'i2', productId: 'dill', name: 'Кріп', amount: null, unit: 'pinch', optional: true },
  ],
});
const stew = recipe('stew', [timerStep('boil', 3600)], {
  title: 'Рагу',
  servings: 4,
  cuisine: 'ukrainian',
  tags: ['dinner', 'spicy'],
  tracks: [{ id: 't1', kind: 'oven', label: 'oven' }],
  ingredients: [
    { id: 'i1', productId: 'chicken', name: 'Курка', amount: 500, unit: 'g', optional: false },
    { id: 'i2', name: 'Яйце перепелине', amount: 2, unit: 'pcs', optional: false },
  ],
});
const salad = recipe('salad', [step('cut')], { title: 'Салат', tags: ['salad'] });

describe('search filters', () => {
  it('C1 · a quick category turns into a filter chip', () => {
    const breakfast = applyCategory(emptyFilters(), 'breakfast');
    expect(activeFilters(breakfast)).toEqual([{ filter: 'dish_type', value: 'breakfast' }]);
    expect(applyCategory(emptyFilters(), 'twenty_minutes').maxMin).toBe(20);
    expect(applyCategory(emptyFilters(), 'for_two').servings).toBe(2);
  });

  it('C1 · «×» on a chip removes just that filter', () => {
    const filters = { ...emptyFilters(['noMeat']), cuisines: ['italian' as const], maxMin: 30 };
    expect(activeCount(filters)).toBe(3);
    const next = removeFilter(filters, { filter: 'cuisine', value: 'italian' });
    expect(next.cuisines).toEqual([]);
    expect(activeCount(next)).toBe(2);
    expect(removeFilter(next, { filter: 'time', value: '30' }).maxMin).toBeNull();
    expect(filterGroups(filters)).toEqual(['time', 'cuisine', 'without']);
  });

  it('C2 · «Скинути» keeps only the «без…» chips from A3', () => {
    expect(resetFilters(['avoid:mushrooms'])).toEqual(emptyFilters(['avoid:mushrooms']));
  });

  it('turns the filters into what the server takes, products through their tags', () => {
    const filters = {
      ...emptyFilters(['noMeat', 'notSpicy', 'noOven', 'custom:Оливки']),
      maxMin: 15,
      withoutProducts: ['dill'],
      dishTypes: ['breakfast' as const],
    };
    expect(toServerFilters(filters, PRODUCTS)).toEqual({
      maxSec: 900,
      dishTypes: ['breakfast'],
      withoutProducts: ['dill', 'chicken', 'pork'],
      withoutTags: ['spicy'],
      withoutWords: ['Оливки'],
      noOven: true,
    });
    expect(toServerFilters(emptyFilters(), PRODUCTS)).toEqual({});
  });
});

describe('search on the device', () => {
  const all = [stew, omelette, salad];

  it('C1 · matches a title, an ingredient or a product name; titles first', () => {
    expect(searchOnDevice(all, 'омлет', emptyFilters(), catalogue, 'uk')).toEqual([omelette]);
    // «яйце»: the stew's ingredient name and the omelette's product, neither in a title.
    expect(searchOnDevice(all, 'яйце', emptyFilters(), catalogue, 'uk')).toEqual([stew, omelette]);
    expect(searchOnDevice(all, '', emptyFilters(), catalogue, 'uk')).toEqual(all);
  });

  it('C2 · time, servings, cuisine, type, diet and equipment', () => {
    const fits = (filters: Partial<ReturnType<typeof emptyFilters>>) =>
      all.filter(item => fitsFilters(item, { ...emptyFilters(), ...filters }, catalogue));
    expect(fits({ maxMin: 15 })).toEqual([omelette, salad]);
    expect(fits({ servings: 4 })).toEqual([stew]);
    expect(fits({ cuisines: ['ukrainian'] })).toEqual([stew]);
    expect(fits({ dishTypes: ['breakfast', 'salad'] })).toEqual([omelette, salad]);
    expect(fits({ diets: ['vegetarian'] })).toEqual([omelette]);
    expect(fits({ equipment: ['oven'] })).toEqual([stew]);
    expect(fits({ difficulty: 'easy' })).toEqual([omelette]);
  });

  it('C2 · «без…» keeps out products, tags, the oven and typed words; optional ones do not count', () => {
    const fits = (filters: Partial<ReturnType<typeof emptyFilters>>) =>
      all.filter(item => fitsFilters(item, { ...emptyFilters(), ...filters }, catalogue));
    expect(fits({ without: ['noMeat'] })).toEqual([omelette, salad]);
    expect(fits({ without: ['notSpicy'] })).toEqual([omelette, salad]);
    expect(fits({ without: ['noOven'] })).toEqual([omelette, salad]);
    expect(fits({ without: ['custom:перепел'] })).toEqual([omelette, salad]);
    expect(fits({ withoutProducts: ['egg'] })).toEqual([stew, salad]);
    expect(fits({ withoutProducts: ['dill'] })).toEqual(all);
  });

  it('C1 · suggests product names from two letters on', () => {
    expect(productSuggestions(PRODUCTS, 'к', 'uk')).toEqual([]);
    expect(productSuggestions(PRODUCTS, 'кр', 'uk')).toEqual(['Кріп']);
  });
});
