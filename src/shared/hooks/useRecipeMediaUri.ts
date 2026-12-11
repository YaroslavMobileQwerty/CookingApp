import { useEffect } from 'react';

import { thumbPath } from '~/domain/recipe/media';
import {
  cacheRecipeMedia,
  cacheRecipeThumb,
  isStoragePath,
  recipeMediaUri,
  recipeThumbUri,
  uploadedFile,
} from '~/shared/services/recipeMedia';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';
import { useRecipeMediaStore } from '~/shared/store/recipeMedia';

// What an image shows for a cover or a step photo: the file on the device (picked here, or
// uploaded from here) or the link of its copy in the image cache. A stored photo seen for the first
// time is signed and shown, and its copy stays on the device, so it shows next time without the
// network; `undefined` until then, and for good when there is no network. `isThumb`: the small
// copy, for a card or a list.
export const useRecipeMediaUri = (
  path: string | undefined,
  isThumb = false,
): string | undefined => {
  const isStored = path !== undefined && isStoragePath(path);
  // Read so the image follows the store; the copy counts only while the file is still there.
  const local = usePhotoUploadsStore(state => (isStored ? state.localByPath[path] : undefined));
  const uploaded = local !== undefined && path !== undefined && uploadedFile(path) !== undefined;
  // Read so the image follows the store once the photo is signed.
  useRecipeMediaStore(state => (isStored ? state.byPath[path] : undefined));
  useRecipeMediaStore(state => (isStored && isThumb ? state.byPath[thumbPath(path)] : undefined));

  useEffect(() => {
    if (path === undefined || !isStoragePath(path) || uploaded) return;
    void (isThumb ? cacheRecipeThumb(path) : cacheRecipeMedia([path]));
  }, [path, uploaded, isThumb]);

  return isThumb ? recipeThumbUri(path) : recipeMediaUri(path);
};
