import { useDiscoverStore } from '~/shared/store/discover';

describe('discover store', () => {
  beforeEach(() => {
    useDiscoverStore.setState({ step: 3, products: ['egg'], pantry: ['salt'] });
  });

  it('C4 «Додати N продуктів» · marks the products on step 1, without repeats or pantry ones', () => {
    useDiscoverStore.getState().markProducts(['tomato', 'egg', 'salt', 'tomato', 'milk']);

    const { step, products } = useDiscoverStore.getState();
    expect(step).toBe(1);
    expect(products).toEqual(['egg', 'tomato', 'milk']);
  });
});
