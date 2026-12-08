import { useEffect } from 'react';

import { cacheRecipeMedia } from '~/shared/services/recipeMedia';

// The covers of a list are loaded together as soon as the list is known, in one request, so a card
// that scrolls into view already has its photo instead of asking for it on arrival. Offline it
// only checks what the device has (`cacheRecipeMedia`).
export const useRecipeMediaPreload = (paths: readonly (string | undefined)[]) => {
  const key = paths.filter(path => path !== undefined).join('\n');

  useEffect(() => {
    if (key) void cacheRecipeMedia(key.split('\n'));
  }, [key]);
};
