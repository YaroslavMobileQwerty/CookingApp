import { Image } from 'expo-image';

import { recipePhotoFiles, thumbPath } from '~/domain/recipe/media';
import type { Recipe } from '~/domain/recipe/types';
import { signRecipeMedia } from '~/shared/api/recipeMedia';
import { reportError } from '~/shared/services/crashReporting';
import { currentFileUri } from '~/shared/services/files';
import { getIsOnline } from '~/shared/services/network';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';
import { useRecipeMediaStore } from '~/shared/store/recipeMedia';

// Covers and step photos on the device (data-offline.mdc). A photo is a path in the private
// `recipe-media` bucket (`base/<recipeId>/…` for the base, `<uid>/<recipeId>/…` for a person's
// recipe, `<uid>/collections/<id>/…` for an H2 cover) or a file still on the device. A stored photo
// this device uploaded shows from its own file (`photoUploads`); any other is loaded into the image
// cache through a signed link, and the link is remembered, so a seen cover and the step photos of a
// saved recipe show without the network. Nothing here throws: a photo that is not on the device
// falls back to the process icon.
//
// Cards and lists show the small copy of a photo (`thumbPath`, made by `scripts/media`), and the
// photo itself when it has none. A photo on screen is shown as soon as its link is signed and loads
// into the cache as it draws; the photos of a saved recipe are loaded ahead (`cacheRecipePhotos`).
// The links asked for within one moment go to the server as one request.
//
// TODO: the system image cache can drop a copy when it runs out of room; files kept with
// `expo-file-system` would not be (owner question П2). Until then F1 checks again and loads what
// was dropped.

// A storage path has no scheme (`file://`, `content://`, `https://`) and is not an absolute path.
export const isStoragePath = (path: string): boolean =>
  !path.startsWith('/') && !/^[a-z][a-z0-9+.-]*:/i.test(path);

// A link the image loads over the network (as opposed to a file on the device).
export const isRemote = (uri: string): boolean => /^https?:\/\//.test(uri);

const asUri = (path: string): string => (path.startsWith('/') ? `file://${path}` : path);

// The file this device uploaded to `path`, when it still has it. A copy that is gone (deleted,
// or left behind by a reinstall) gives way to the stored photo.
export const uploadedFile = (path: string): string | undefined => {
  const local = usePhotoUploadsStore.getState().localByPath[path];
  return local ? currentFileUri(asUri(local)) : undefined;
};

// What an image shows for a photo right now, without a request: the file on the device, or the
// link its copy in the image cache is kept under.
export const recipeMediaUri = (path: string | undefined): string | undefined => {
  if (!path) return undefined;
  if (!isStoragePath(path)) return currentFileUri(asUri(path));
  const uploaded = uploadedFile(path);
  if (uploaded) return uploaded;
  return useRecipeMediaStore.getState().byPath[path];
};

const inFlight = new Map<string, Promise<void>>();

// Long enough for every card of a list that appeared at once to join, short enough not to be seen.
const BATCH_WINDOW_MS = 30;

let batch: { paths: Set<string>; signed: Promise<Record<string, string>> } | null = null;

// One signing request for every path asked for within the window.
const signTogether = (paths: readonly string[]): Promise<Record<string, string>> => {
  if (!batch) {
    const wanted = new Set<string>();
    const signed = new Promise<Record<string, string>>((resolve, reject) => {
      setTimeout(() => {
        batch = null;
        signRecipeMedia([...wanted]).then(resolve, reject);
      }, BATCH_WINDOW_MS);
    });
    batch = { paths: wanted, signed };
  }
  paths.forEach(path => batch?.paths.add(path));
  return batch.signed;
};

const isCached = async (urls: string[]): Promise<Set<string>> => {
  const found = await Promise.all(
    urls.map(async url => ((await Image.getCachePathAsync(url).catch(() => null)) ? url : null)),
  );
  return new Set(found.filter(url => url !== null));
};

const load = async (paths: string[], isAhead: boolean): Promise<void> => {
  const known = useRecipeMediaStore.getState().byPath;
  const cached = await isCached(paths.flatMap(path => (known[path] ? [known[path]] : [])));
  const missing = paths.filter(path => !known[path] || !cached.has(known[path]));
  if (missing.length === 0 || !getIsOnline()) return;
  const signed = await signTogether(missing);
  const entries = Object.fromEntries(
    missing.flatMap(path => (signed[path] ? [[path, signed[path]] as const] : [])),
  );
  if (Object.keys(entries).length === 0) return;
  // Shown at once; the image keeps its copy on disk as it draws.
  useRecipeMediaStore.getState().record(entries);
  if (isAhead) {
    await Promise.all(
      Object.values(entries).map(url => Image.prefetch(url, 'disk').catch(() => false)),
    );
  }
};

const cache = (paths: readonly string[], isAhead: boolean): Promise<void> => {
  const remote = [...new Set(paths)].filter(path => isStoragePath(path) && !uploadedFile(path));
  const waiting = remote.flatMap(path => inFlight.get(path) ?? []);
  const fresh = remote.filter(path => !inFlight.has(path));
  if (fresh.length === 0) return Promise.all(waiting).then(() => undefined);
  const task = load(fresh, isAhead).catch((error: unknown) => {
    // Offline or a refused link: the photo stays off the device and the icon stands in for it.
    if (getIsOnline()) reportError(error, 'recipeMedia.cache');
  });
  fresh.forEach(path => inFlight.set(path, task));
  return Promise.all([task, ...waiting]).then(() => {
    fresh.forEach(path => inFlight.delete(path));
  });
};

// Signs every photo of `paths` the cache does not hold, so the images on screen can show it.
// Offline it only checks.
export const cacheRecipeMedia = (paths: readonly string[]): Promise<void> => cache(paths, false);

// Photos stored before their small copies were made, or uploaded by an older version: shown whole.
// Kept until the app restarts.
const withoutThumb = new Set<string>();

// What a card or a list shows for `path`: its small copy, or the photo itself when it has none.
export const recipeThumbUri = (path: string | undefined): string | undefined => {
  if (!path || !isStoragePath(path) || uploadedFile(path) || withoutThumb.has(path)) {
    return recipeMediaUri(path);
  }
  return useRecipeMediaStore.getState().byPath[thumbPath(path)] ?? recipeMediaUri(path);
};

// `cacheRecipeMedia` for a card: the small copy, and the photo itself when there is none.
export const cacheRecipeThumb = async (path: string): Promise<void> => {
  if (!isStoragePath(path) || uploadedFile(path)) return;
  if (withoutThumb.has(path)) return cacheRecipeMedia([path]);
  const thumb = thumbPath(path);
  await cacheRecipeMedia([thumb]);
  if (useRecipeMediaStore.getState().byPath[thumb] || !getIsOnline()) return;
  withoutThumb.add(path);
  await cacheRecipeMedia([path]);
};

// `cacheRecipeThumb` for a whole list, signed in one request.
export const cacheRecipeThumbs = (paths: readonly string[]): Promise<void> =>
  Promise.all([...new Set(paths)].map(cacheRecipeThumb)).then(() => undefined);

// «Почати готувати» never needs a request: the cover and every step photo of the recipes, loaded
// when a recipe is saved and checked again on F1 (data-offline.mdc).
export const cacheRecipePhotos = (recipes: readonly Recipe[]): Promise<void> =>
  cache(recipes.flatMap(recipePhotoFiles), true);

// C5: the covers of the first recipes on a list, whole and on disk ahead, so the recipe opens on
// D1 with its photo already there.
export const cacheRecipeCovers = (paths: readonly string[]): Promise<void> => cache(paths, true);
