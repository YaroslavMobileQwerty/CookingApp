import { useEffect } from 'react';

import { cacheRecipeMedia, isStoragePath, recipeMediaUri } from '~/shared/services/recipeMedia';
import { usePhotoUploadsStore } from '~/shared/store/photoUploads';
import { useRecipeMediaStore } from '~/shared/store/recipeMedia';

// What an image shows for a cover or a step photo: the file on the device (picked here, or
// uploaded from here) or the link of its copy in the image cache. A stored photo seen for the first
// time is loaded and remembered, so it shows next time without the network; `undefined` until then,
// and for good when there is no network.
export const useRecipeMediaUri = (path: string | undefined): string | undefined => {
  const isStored = path !== undefined && isStoragePath(path);
  const uploaded = usePhotoUploadsStore(state => (isStored ? state.localByPath[path] : undefined));
  // Read so the image follows the store once the photo is loaded.
  useRecipeMediaStore(state => (isStored ? state.byPath[path] : undefined));

  useEffect(() => {
    if (path !== undefined && isStoragePath(path) && !uploaded) void cacheRecipeMedia([path]);
  }, [path, uploaded]);

  return recipeMediaUri(path);
};
