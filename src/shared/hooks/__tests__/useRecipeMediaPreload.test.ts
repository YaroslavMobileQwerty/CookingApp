import { renderHook } from '@testing-library/react-native';

import { useRecipeMediaPreload } from '~/shared/hooks/useRecipeMediaPreload';
import { cacheRecipeThumbs } from '~/shared/services/recipeMedia';

jest.mock('~/shared/services/recipeMedia', () => ({
  cacheRecipeThumbs: jest.fn(async () => undefined),
}));

describe('useRecipeMediaPreload', () => {
  beforeEach(() => jest.clearAllMocks());

  it('asks for the small copy of every cover of the list at once, skipping recipes without one', async () => {
    await renderHook(() =>
      useRecipeMediaPreload(['base/1/cover.jpg', undefined, 'base/2/cover.jpg']),
    );

    expect(cacheRecipeThumbs).toHaveBeenCalledTimes(1);
    expect(cacheRecipeThumbs).toHaveBeenCalledWith(['base/1/cover.jpg', 'base/2/cover.jpg']);
  });

  it('asks again only when the list changes', async () => {
    const { rerender } = await renderHook(
      ({ paths }: { paths: (string | undefined)[] }) => useRecipeMediaPreload(paths),
      { initialProps: { paths: ['base/1/cover.jpg'] } },
    );
    await rerender({ paths: ['base/1/cover.jpg'] });
    expect(cacheRecipeThumbs).toHaveBeenCalledTimes(1);

    await rerender({ paths: ['base/1/cover.jpg', 'base/3/cover.jpg'] });
    expect(cacheRecipeThumbs).toHaveBeenCalledTimes(2);
    expect(cacheRecipeThumbs).toHaveBeenLastCalledWith(['base/1/cover.jpg', 'base/3/cover.jpg']);
  });

  it('asks for nothing when no recipe has a cover', async () => {
    await renderHook(() => useRecipeMediaPreload([undefined]));

    expect(cacheRecipeThumbs).not.toHaveBeenCalled();
  });
});
