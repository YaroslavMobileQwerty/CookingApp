import { MAX_RECENT, useRecentRecipesStore } from '~/shared/store/recentRecipes';

describe('recentRecipes store', () => {
  beforeEach(() => {
    useRecentRecipesStore.setState({ ids: [] });
  });

  it('B1 · the last opened recipe comes first, without repeats, up to six', () => {
    ['a', 'b', 'c', 'a'].forEach(id => useRecentRecipesStore.getState().open(id));
    expect(useRecentRecipesStore.getState().ids).toEqual(['a', 'c', 'b']);

    ['d', 'e', 'f', 'g', 'h'].forEach(id => useRecentRecipesStore.getState().open(id));
    expect(useRecentRecipesStore.getState().ids).toHaveLength(MAX_RECENT);
    expect(useRecentRecipesStore.getState().ids[0]).toBe('h');
  });

  it('B1 · «×» takes the card off the strip', () => {
    ['a', 'b'].forEach(id => useRecentRecipesStore.getState().open(id));
    useRecentRecipesStore.getState().remove('a');
    expect(useRecentRecipesStore.getState().ids).toEqual(['b']);
  });
});
