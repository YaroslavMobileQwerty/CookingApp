import { thumbPath } from '~/domain/recipe/media';
import type { Recipe } from '~/domain/recipe/types';

import type { EncodedPhoto } from '../media/encode';

import type { Fetch, MediaWikiClient } from './mediawiki';
import type { Doubt, StoredFile } from './record';
import type { FileInfo } from './types';

// Stage 6: covers and step photos are copied into our own storage (`recipe-media/base/…`) with
// the author and licence of each file; we never link to someone else's server. A file without a
// licence we can use is dropped, and the step shows its process animation instead.

export interface MediaStorage {
  upload: (path: string, bytes: Uint8Array, contentType: string) => Promise<void>;
  // Shrinks a downloaded file into the photo, its small copy and a blurhash. Left out in a dry run
  // and in tests, where the file is stored as it came.
  encode?: (bytes: Uint8Array) => Promise<EncodedPhoto>;
}

// Licences that allow copying and changing with attribution.
const USABLE = /^(cc[ -]by(-sa)?[ -]\d(\.\d)?|cc0|public domain|pd|gfdl)/i;

export const usableLicense = (license: string | undefined): boolean =>
  !!license && USABLE.test(license.trim());

const extension = (name: string): string => {
  const match = /\.([a-z0-9]+)$/i.exec(name);
  return (match?.[1] ?? 'jpg').toLowerCase().replace('jpeg', 'jpg');
};

const JPEG = 'image/jpeg';

const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};

export interface MediaResult {
  cover?: StoredFile;
  steps: Record<string, StoredFile>;
  dropped: string[];
  doubts: Doubt[];
}

export const copyMedia = async (
  recipe: Recipe,
  wiki: MediaWikiClient,
  fetch: Fetch,
  storage: MediaStorage,
): Promise<MediaResult> => {
  const wanted = [
    ...(recipe.coverPhoto ? [{ key: 'cover', name: recipe.coverPhoto }] : []),
    ...recipe.steps.flatMap(step => (step.photo ? [{ key: step.id, name: step.photo.file }] : [])),
  ];
  const result: MediaResult = { steps: {}, dropped: [], doubts: [] };
  if (wanted.length === 0) return result;

  const infos = new Map<string, FileInfo>(
    (await wiki.files([...new Set(wanted.map(item => item.name))])).map(info => [
      info.name.replace(/_/g, ' '),
      info,
    ]),
  );

  for (const { key, name } of wanted) {
    const info = infos.get(name.replace(/_/g, ' '));
    if (!info || !usableLicense(info.license)) {
      result.dropped.push(name);
      result.doubts.push({
        stage: 'media',
        kind: info ? 'licenseNotUsable' : 'fileMissing',
        targetId: key,
        detail: `${name}${info?.license ? ` (${info.license})` : ''}`,
      });
      continue;
    }
    const response = await fetch(info.url);
    if (!response.ok) {
      result.dropped.push(name);
      result.doubts.push({ stage: 'media', kind: 'downloadFailed', targetId: key, detail: name });
      continue;
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    const encoded = storage.encode ? await storage.encode(bytes) : undefined;
    const ext = encoded ? 'jpg' : extension(name);
    const path = `base/${recipe.id}/${key}.${ext}`;
    if (encoded) {
      await storage.upload(path, encoded.photo, JPEG);
      await storage.upload(thumbPath(path), encoded.thumb, JPEG);
    } else {
      await storage.upload(path, bytes, CONTENT_TYPES[ext] ?? 'application/octet-stream');
    }
    const stored: StoredFile = {
      file: path,
      ...(encoded ? { blurhash: encoded.blurhash } : {}),
      ...(info.author ? { author: info.author } : {}),
      ...(info.license ? { license: info.license } : {}),
      ...(info.descriptionUrl ? { sourceUrl: info.descriptionUrl } : {}),
    };
    if (key === 'cover') result.cover = stored;
    else result.steps[key] = stored;
  }
  return result;
};

// The recipe pointing at the copies; dropped files leave the step without a photo.
export const withStoredMedia = (
  recipe: Recipe,
  media: Pick<MediaResult, 'cover' | 'steps'>,
): Recipe => {
  const { coverPhoto: _cover, ...rest } = recipe;
  return {
    ...rest,
    ...(media.cover ? { coverPhoto: media.cover.file } : {}),
    steps: recipe.steps.map(step => {
      const { photo: _photo, ...stepRest } = step;
      const stored = media.steps[step.id];
      return stored ? { ...stepRest, photo: stored } : stepRest;
    }),
  };
};
