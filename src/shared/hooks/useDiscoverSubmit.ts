import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { negativeFromTastes } from '~/domain/discover/moods';
import { track } from '~/shared/services/analytics';
import { discoverQuery, useDiscoverStore } from '~/shared/store/discover';
import { usePreferencesStore } from '~/shared/store/preferences';

// The way of «Не знаю, що хочу» that «Підібрати» was pressed on.
export type DiscoverSubmitPath = 'products' | 'photo' | 'mood';

// «Підібрати» on «Що є вдома», «Чого хочеться» and C4 (docs/06-interactions/C-search.md): C5
// shows this path's results. The photo hands its products to «Що є вдома», which takes its place
// under C5, so «назад» and «Змінити» lead there.
export const useDiscoverSubmit = () => {
  const router = useRouter();
  const tastes = usePreferencesStore(state => state.tastes);

  return useCallback(
    (path: DiscoverSubmitPath) => {
      const store = useDiscoverStore.getState();
      const resultsPath = path === 'mood' ? 'mood' : 'products';
      store.setPath(resultsPath);
      const query = discoverQuery({ ...store, path: resultsPath }, negativeFromTastes(tastes));
      track('discover_submitted', {
        path,
        products_count: query.products.length,
        positive_count:
          query.dishTypes.length +
          query.moods.length +
          query.cuisines.length +
          query.difficulties.length,
        negative_count: query.negative.length,
        time_limit_min: query.timeLimitMin,
        servings: store.servings,
      });
      if (path === 'photo') router.replace('/discover/products');
      router.push('/discover/results');
    },
    [router, tastes],
  );
};
