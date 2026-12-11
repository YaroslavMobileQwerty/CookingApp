import { NO_LIMIT } from '~/domain/discover/match';
import { discoverQuery, useDiscoverStore } from '~/shared/store/discover';

describe('discover store', () => {
  beforeEach(() => {
    useDiscoverStore.setState({
      path: 'products',
      products: ['egg'],
      pantry: ['salt'],
      dishTypes: ['soup'],
      moods: ['quick'],
      cuisines: [],
      difficulties: [],
      negative: null,
      timeLimitMin: 30,
      servings: 2,
    });
  });

  // C4 «Підібрати · N»: the photo's products replace the ticked ones.
  it('replaces the products, without repeats or pantry ones', () => {
    useDiscoverStore.getState().setProducts(['tomato', 'salt', 'tomato', 'milk']);

    expect(useDiscoverStore.getState().products).toEqual(['tomato', 'milk']);
  });

  it('keeps the servings between 1 and 12', () => {
    const { setServings } = useDiscoverStore.getState();
    setServings(0);
    expect(useDiscoverStore.getState().servings).toBe(1);
    setServings(40);
    expect(useDiscoverStore.getState().servings).toBe(12);
  });

  // C5 shows the results of one path; the other path's choice stays but asks nothing.
  it('asks only what the chosen path asks', () => {
    const state = useDiscoverStore.getState();

    const products = discoverQuery(state, ['noMeat']);
    expect(products.products).toEqual(['egg']);
    expect(products.dishTypes).toEqual([]);
    expect(products.moods).toEqual([]);
    expect(products.timeLimitMin).toBe(NO_LIMIT);
    expect(products.negative).toEqual(['noMeat']);

    const mood = discoverQuery({ ...state, path: 'mood' }, ['noMeat']);
    expect(mood.products).toEqual([]);
    expect(mood.dishTypes).toEqual(['soup']);
    expect(mood.moods).toEqual(['quick']);
    expect(mood.timeLimitMin).toBe(30);
  });

  it('uses the chips the person changed over the A3 ones', () => {
    useDiscoverStore.setState({ negative: ['notSpicy'] });

    expect(discoverQuery(useDiscoverStore.getState(), ['noMeat']).negative).toEqual(['notSpicy']);
  });
});
