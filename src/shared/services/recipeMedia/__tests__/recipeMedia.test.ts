import { Image } from 'expo-image';

import { signRecipeMedia } from '~/shared/api/recipeMedia';
import { reportError } from '~/shared/services/crashReporting';
import { getIsOnline } from '~/shared/services/network';
import {
  cacheRecipeMedia,
  cacheRecipePhotos,
  cacheRecipeThumb,
  cacheRecipeThumbs,
  recipeMediaUri,
  recipeThumbUri,
} from '~/shared/services/recipeMedia';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';
import { useRecipeMediaStore } from '~/shared/store/recipeMedia';
import { recipe, step } from '~/domain/recipe/__tests__/fixtures';

jest.mock('~/shared/api/recipeMedia', () => ({ signRecipeMedia: jest.fn() }));
jest.mock('~/shared/services/network', () => ({ getIsOnline: jest.fn(() => true) }));
jest.mock('~/shared/services/crashReporting', () => ({ reportError: jest.fn() }));

const sign = jest.mocked(signRecipeMedia);
const isOnline = jest.mocked(getIsOnline);
const prefetch = jest.fn<Promise<boolean>, [string, string?]>();
// The links whose copy is in the image cache.
let onDisk = new Set<string>();
const getCachePathAsync = jest.fn((url: string) =>
  Promise.resolve(onDisk.has(url) ? `/cache/${url.length}` : null),
);

const signed = (path: string) => `https://storage/sign/${path}?token=t`;

beforeEach(() => {
  jest.clearAllMocks();
  useRecipeMediaStore.setState({ byPath: {} });
  isOnline.mockReturnValue(true);
  sign.mockImplementation(async paths =>
    Object.fromEntries(paths.map(path => [path, signed(path)])),
  );
  prefetch.mockResolvedValue(true);
  onDisk = new Set();
  Object.assign(Image, { prefetch, getCachePathAsync });
});

describe('recipe media', () => {
  it('signs a stored photo and remembers its link, without loading it twice', async () => {
    await cacheRecipeMedia(['base/r/cover.jpg']);

    expect(sign).toHaveBeenCalledWith(['base/r/cover.jpg']);
    // The image on screen loads it into the cache as it draws.
    expect(prefetch).not.toHaveBeenCalled();
    expect(recipeMediaUri('base/r/cover.jpg')).toBe(signed('base/r/cover.jpg'));
  });

  it('does not load a photo the image cache still holds', async () => {
    useRecipeMediaStore.setState({ byPath: { 'base/r/s1.jpg': 'https://old' } });
    onDisk = new Set(['https://old']);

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

  it('a photo that failed to load is signed again next time', async () => {
    prefetch.mockResolvedValue(false);
    await cacheRecipePhotos([recipe('r', [step('s1', { photo: { file: 'base/r/s1.jpg' } })])]);

    await cacheRecipeMedia(['base/r/s1.jpg']);

    expect(sign).toHaveBeenCalledTimes(2);
  });

  it('the links asked for within one moment go as one request', async () => {
    await Promise.all([
      cacheRecipeMedia(['base/a/cover.jpg']),
      cacheRecipeMedia(['base/b/cover.jpg']),
      cacheRecipeMedia(['base/c/cover.jpg']),
    ]);

    expect(sign).toHaveBeenCalledTimes(1);
    expect(sign).toHaveBeenCalledWith(['base/a/cover.jpg', 'base/b/cover.jpg', 'base/c/cover.jpg']);
  });

  it('a card gets the small copy of a photo', async () => {
    await cacheRecipeThumbs(['base/r/cover.png', 'base/q/cover.jpg']);

    expect(sign).toHaveBeenCalledWith(['base/r/thumb/cover.jpg', 'base/q/thumb/cover.jpg']);
    expect(recipeThumbUri('base/r/cover.png')).toBe(signed('base/r/thumb/cover.jpg'));
  });

  it('a photo without a small copy is shown whole in a card', async () => {
    sign.mockImplementation(async paths =>
      Object.fromEntries(
        paths.filter(path => !path.includes('/thumb/')).map(path => [path, signed(path)]),
      ),
    );

    await cacheRecipeThumb('u1/r1/old.jpg');

    expect(recipeThumbUri('u1/r1/old.jpg')).toBe(signed('u1/r1/old.jpg'));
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
    // Loaded ahead, so «Почати готувати» needs no request.
    expect(prefetch).toHaveBeenCalledWith(signed('base/r/cover.jpg'), 'disk');
    expect(prefetch).toHaveBeenCalledWith(signed('base/r/s1.jpg'), 'disk');
  });
});
