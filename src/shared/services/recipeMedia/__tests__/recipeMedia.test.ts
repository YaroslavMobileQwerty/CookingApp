import { Image } from 'react-native';

import { signRecipeMedia } from '~/shared/api/recipeMedia';
import { reportError } from '~/shared/services/crashReporting';
import { getIsOnline } from '~/shared/services/network';
import { cacheRecipeMedia, cacheRecipePhotos, recipeMediaUri } from '~/shared/services/recipeMedia';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';
import { useRecipeMediaStore } from '~/shared/store/recipeMedia';
import { recipe, step } from '~/domain/recipe/__tests__/fixtures';

jest.mock('~/shared/api/recipeMedia', () => ({ signRecipeMedia: jest.fn() }));
jest.mock('~/shared/services/network', () => ({ getIsOnline: jest.fn(() => true) }));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

const sign = jest.mocked(signRecipeMedia);
const isOnline = jest.mocked(getIsOnline);
const prefetch = jest.fn<Promise<boolean>, [string]>();
const queryCache = jest.fn<
  Promise<Record<string, 'memory' | 'disk' | 'disk/memory'>>,
  [string[]]
>();

const signed = (path: string) => `https://storage/sign/${path}?token=t`;

beforeEach(() => {
  jest.clearAllMocks();
  useRecipeMediaStore.setState({ byPath: {} });
  isOnline.mockReturnValue(true);
  sign.mockImplementation(async paths =>
    Object.fromEntries(paths.map(path => [path, signed(path)])),
  );
  prefetch.mockResolvedValue(true);
  queryCache.mockResolvedValue({});
  Object.assign(Image, { prefetch, queryCache });
});

describe('recipe media', () => {
  it('loads a stored photo into the image cache and remembers its link', async () => {
    await cacheRecipeMedia(['base/r/cover.jpg']);

    expect(sign).toHaveBeenCalledWith(['base/r/cover.jpg']);
    expect(prefetch).toHaveBeenCalledWith(signed('base/r/cover.jpg'));
    expect(recipeMediaUri('base/r/cover.jpg')).toBe(signed('base/r/cover.jpg'));
  });

  it('does not load a photo the image cache still holds', async () => {
    useRecipeMediaStore.setState({ byPath: { 'base/r/s1.jpg': 'https://old' } });
    queryCache.mockResolvedValue({ 'https://old': 'disk' });

    await cacheRecipeMedia(['base/r/s1.jpg']);

    expect(sign).not.toHaveBeenCalled();
    expect(recipeMediaUri('base/r/s1.jpg')).toBe('https://old');
  });

  it('F1 · loads again a photo the image cache dropped', async () => {
    useRecipeMediaStore.setState({ byPath: { 'base/r/s1.jpg': 'https://old' } });

    await cacheRecipeMedia(['base/r/s1.jpg']);

    expect(sign).toHaveBeenCalledWith(['base/r/s1.jpg']);
    expect(recipeMediaUri('base/r/s1.jpg')).toBe(signed('base/r/s1.jpg'));
  });

  it('a photo that fails to load is not remembered', async () => {
    prefetch.mockResolvedValue(false);

    await cacheRecipeMedia(['base/r/s1.jpg']);

    expect(recipeMediaUri('base/r/s1.jpg')).toBeUndefined();
  });

  it('offline it only looks, and asks nothing', async () => {
    isOnline.mockReturnValue(false);

    await cacheRecipeMedia(['base/r/s1.jpg']);

    expect(sign).not.toHaveBeenCalled();
    expect(prefetch).not.toHaveBeenCalled();
  });

  it('never throws: a refused link is reported and the icon stands in', async () => {
    sign.mockRejectedValue(new Error('refused'));

    await expect(cacheRecipeMedia(['base/r/s1.jpg'])).resolves.toBeUndefined();
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), 'recipeMedia.cache');
    expect(recipeMediaUri('base/r/s1.jpg')).toBeUndefined();
  });

  it('a photo on the device shows as it is and is never loaded', async () => {
    await cacheRecipeMedia(['file:///picked.jpg', '/picked.jpg']);

    expect(sign).not.toHaveBeenCalled();
    expect(recipeMediaUri('/picked.jpg')).toBe('file:///picked.jpg');
    expect(recipeMediaUri('file:///picked.jpg')).toBe('file:///picked.jpg');
  });

  it('a photo this device uploaded shows from its own file and is never loaded', async () => {
    usePhotoUploadsStore.setState({
      localByPath: { 'u1/r1/abc.jpg': 'file:///picked.jpg' },
    });

    await cacheRecipeMedia(['u1/r1/abc.jpg']);

    expect(sign).not.toHaveBeenCalled();
    expect(recipeMediaUri('u1/r1/abc.jpg')).toBe('file:///picked.jpg');
    usePhotoUploadsStore.setState({ localByPath: {} });
  });

  it('a person’s photo and an H2 cover are stored photos too', async () => {
    await cacheRecipeMedia(['u1/r1/abc.jpg', 'u1/collections/c1/cover.jpg', 'content://x/1']);

    expect(sign).toHaveBeenCalledWith(['u1/r1/abc.jpg', 'u1/collections/c1/cover.jpg']);
    expect(recipeMediaUri('content://x/1')).toBe('content://x/1');
  });

  it('asks for a photo once while it is being loaded', async () => {
    await Promise.all([cacheRecipeMedia(['base/r/a.jpg']), cacheRecipeMedia(['base/r/a.jpg'])]);

    expect(sign).toHaveBeenCalledTimes(1);
  });

  it('a recipe brings its cover and every step photo', async () => {
    await cacheRecipePhotos([
      recipe('r', [step('s1', { photo: { file: 'base/r/s1.jpg' } })], {
        coverPhoto: 'base/r/cover.jpg',
      }),
    ]);

    expect(sign).toHaveBeenCalledWith(['base/r/cover.jpg', 'base/r/s1.jpg']);
  });
});
