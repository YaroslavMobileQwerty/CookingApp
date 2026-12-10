import { recipe, step } from '~/domain/recipe/__tests__/fixtures';

import { copyMedia, type MediaStorage } from '../media';
import type { Fetch, MediaWikiClient } from '../mediawiki';

const wiki: MediaWikiClient = {
  categoryPages: async () => [],
  pages: async () => [],
  files: async names =>
    names.map(name => ({
      name,
      url: `https://wiki/${name}`,
      author: 'A',
      license: 'CC BY-SA 4.0',
    })),
};

const fetchBytes: Fetch = async () => ({
  ok: true,
  status: 200,
  json: async () => ({}),
  arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer,
  headers: { get: () => null },
});

const dish = recipe('r1', [step('s1', { photo: { file: 'Fried egg.png' } })], {
  coverPhoto: 'Omelette.png',
});

describe('copyMedia', () => {
  it('stores the shrunk photo as JPEG, its small copy in thumb/ and the blurhash', async () => {
    const uploads: { path: string; type: string; size: number }[] = [];
    const storage: MediaStorage = {
      upload: async (path, bytes, type) => void uploads.push({ path, type, size: bytes.length }),
      encode: async () => ({
        photo: new Uint8Array(2),
        thumb: new Uint8Array(1),
        blurhash: 'LKO2?U%2Tw=w',
      }),
    };

    const result = await copyMedia(dish, wiki, fetchBytes, storage);

    expect(uploads).toEqual([
      { path: 'base/r1/cover.jpg', type: 'image/jpeg', size: 2 },
      { path: 'base/r1/thumb/cover.jpg', type: 'image/jpeg', size: 1 },
      { path: 'base/r1/s1.jpg', type: 'image/jpeg', size: 2 },
      { path: 'base/r1/thumb/s1.jpg', type: 'image/jpeg', size: 1 },
    ]);
    expect(result.cover).toMatchObject({ file: 'base/r1/cover.jpg', blurhash: 'LKO2?U%2Tw=w' });
  });

  it('without an encoder (a dry run) the file goes as it came', async () => {
    const uploads: string[] = [];

    await copyMedia(dish, wiki, fetchBytes, { upload: async path => void uploads.push(path) });

    expect(uploads).toEqual(['base/r1/cover.png', 'base/r1/s1.png']);
  });
});
