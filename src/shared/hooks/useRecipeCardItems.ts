import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { ProcessGroup } from '~/domain/cooking/process';
import type { SearchHit } from '~/shared/api/search';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';

export interface RecipeCardItem {
  id: string;
  title: string;
  meta: string;
  parallel?: string;
  process: ProcessGroup;
  coverPhoto?: string;
  coverBlurhash?: string;
}

// The words of a recipe card (README «Картка рецепта»): «35 хв» and «2 процеси паралельно».
export const useRecipeCardItems = (hits: readonly SearchHit[]): RecipeCardItem[] => {
  const { t } = useTranslation();
  const format = useCookingFormat();
  return useMemo(
    () =>
      hits.map(hit => ({
        id: hit.id,
        title: hit.title,
        meta: hit.totalSec === null ? '' : format.duration(hit.totalSec),
        parallel:
          hit.parallelTimers !== null && hit.parallelTimers > 1
            ? t('book.parallel', { count: hit.parallelTimers })
            : undefined,
        process: hit.process,
        ...(hit.coverPhoto ? { coverPhoto: hit.coverPhoto } : {}),
        ...(hit.coverBlurhash ? { coverBlurhash: hit.coverBlurhash } : {}),
      })),
    [hits, format, t],
  );
};
