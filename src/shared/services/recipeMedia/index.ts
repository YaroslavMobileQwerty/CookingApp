import { Image } from 'react-native';

import { recipePhotoFiles } from '~/domain/recipe/media';
import type { Recipe } from '~/domain/recipe/types';
import { signRecipeMedia } from '~/shared/api/recipeMedia';
import { reportError } from '~/shared/services/crashReporting';
import { getIsOnline } from '~/shared/services/network';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';
import { useRecipeMediaStore } from '~/shared/store/recipeMedia';

// Covers and step photos on the device (data-offline.mdc). A photo is a path in the private
// `recipe-media` bucket (`base/<recipeId>/…` for the base, `<uid>/<recipeId>/…` for a person's
// recipe, `<uid>/collections/<id>/…` for an H2 cover) or a file still on the device. A stored photo
// this device uploaded shows from its own file (`photoUploads`); any other is loaded into the image
// cache once through a signed link, and the link is remembered, so a seen cover and the step photos
// of a saved recipe show without the network. Nothing here throws: a photo that is not on the
// device falls back to the process icon.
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

// The file this device uploaded to `path`, when it still has it.
const uploadedFile = (path: string): string | undefined =>
  usePhotoUploadsStore.getState().localByPath[path];

// What an image shows for a photo right now, without a request: the file on the device, or the
// link its copy in the image cache is kept under.
export const recipeMediaUri = (path: string | undefined): string | undefined => {
  if (!path) return undefined;
  if (!isStoragePath(path)) return asUri(path);
  const uploaded = uploadedFile(path);
  if (uploaded) return asUri(uploaded);
  return useRecipeMediaStore.getState().byPath[path];
};

const inFlight = new Map<string, Promise<void>>();

const isCached = async (urls: string[]): Promise<Set<string>> => {
  if (urls.length === 0) return new Set();
  const found = await Image.queryCache(urls);
  return new Set(Object.keys(found));
};

const load = async (paths: string[]): Promise<void> => {
  const known = useRecipeMediaStore.getState().byPath;
  const cached = await isCached(paths.flatMap(path => (known[path] ? [known[path]] : [])));
  const missing = paths.filter(path => !known[path] || !cached.has(known[path]));
  if (missing.length === 0 || !getIsOnline()) return;
  const signed = await signRecipeMedia(missing);
  const loaded = await Promise.all(
    Object.entries(signed).map(async ([path, url]) =>
      (await Image.prefetch(url).catch(() => false)) ? ([path, url] as const) : null,
    ),
  );
  const entries = Object.fromEntries(loaded.filter(entry => entry !== null));
  if (Object.keys(entries).length > 0) useRecipeMediaStore.getState().record(entries);
};

// Loads into the image cache every photo of `paths` that is not there yet. Offline it only checks.
export const cacheRecipeMedia = (paths: readonly string[]): Promise<void> => {
  const remote = [...new Set(paths)].filter(path => isStoragePath(path) && !uploadedFile(path));
  const waiting = remote.flatMap(path => inFlight.get(path) ?? []);
  const fresh = remote.filter(path => !inFlight.has(path));
  if (fresh.length === 0) return Promise.all(waiting).then(() => undefined);
  const task = load(fresh).catch((error: unknown) => {
    // Offline or a refused link: the photo stays off the device and the icon stands in for it.
    if (getIsOnline()) reportError(error, 'recipeMedia.cache');
  });
  fresh.forEach(path => inFlight.set(path, task));
  return Promise.all([task, ...waiting]).then(() => {
    fresh.forEach(path => inFlight.delete(path));
  });
};

// «Почати готувати» never needs a request: the cover and every step photo of the recipes, loaded
// when a recipe is saved and checked again on F1 (data-offline.mdc).
export const cacheRecipePhotos = (recipes: readonly Recipe[]): Promise<void> =>
  cacheRecipeMedia(recipes.flatMap(recipePhotoFiles));
