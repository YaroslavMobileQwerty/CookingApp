import { useEffect } from 'react';

import { cacheRecipeThumbs } from '~/shared/services/recipeMedia';

// The covers of a list are signed together as soon as the list is known, in one request, so a card
// that scrolls into view already has its photo instead of asking for it on arrival. Cards show the
// small copies, so those are what is asked for. Offline it only checks what the device has.
export const useRecipeMediaPreload = (paths: readonly (string | undefined)[]) => {
  const key = paths.filter(path => path !== undefined).join('\n');

  useEffect(() => {
    if (key) void cacheRecipeThumbs(key.split('\n'));
  }, [key]);
};
