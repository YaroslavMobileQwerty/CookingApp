import { useEffect, useRef } from 'react';

import { recipePhotoFiles } from '~/domain/recipe/media';
import type { Recipe } from '~/domain/recipe/types';
import { cacheRecipePhotos } from '~/shared/services/recipeMedia';
import { useNetworkStore } from '~/shared/store/network';
import { useOwnRecipesStore } from '~/shared/store/ownRecipes';
import { useSavedRecipesStore } from '~/shared/store/savedRecipes';
import { useServerRecipesStore } from '~/shared/store/serverRecipes';

// A recipe in the book is kept whole on the device, cover and step photos included, so
// «Почати готувати» never needs a request (data-offline.mdc). The photos are loaded when a recipe
// is saved, whichever screen saved it, and once a launch for the rest of the book, which also
// brings back a copy the image cache dropped. Without the network it waits for the network.
// Mounted once in the root layout.
export const useBookMedia = () => {
  const own = useOwnRecipesStore(state => state.byId);
  const saved = useSavedRecipesStore(state => state.byId);
  const opened = useServerRecipesStore(state => state.byId);
  const isOnline = useNetworkStore(state => state.isOnline);
  // `id:files` handled in this launch: a recipe whose photos change is loaded again.
  const handled = useRef(new Set<string>());

  useEffect(() => {
    if (!isOnline) return;
    const book: Recipe[] = [
      ...Object.values(own),
      ...Object.keys(saved).flatMap(id => opened[id] ?? []),
    ];
    const fresh = book.filter(recipe => {
      const files = recipePhotoFiles(recipe);
      if (files.length === 0) return false;
      const key = `${recipe.id}:${files.join('|')}`;
      if (handled.current.has(key)) return false;
      handled.current.add(key);
      return true;
    });
    if (fresh.length > 0) void cacheRecipePhotos(fresh);
  }, [own, saved, opened, isOnline]);
};
