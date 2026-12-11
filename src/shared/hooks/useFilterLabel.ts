import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import type { NegativeChip } from '~/domain/discover/moods';
import type { RecipeLocale } from '~/domain/recipe/types';
import { type ActiveFilter, EXTRA_SEARCH_CUISINES } from '~/domain/search/filters';
import { useProductCatalogue } from '~/shared/api/queries/products';

// The words of a C1 filter chip and of its C2 twin, from the labels the app already has: A3 for
// cuisine, diet and equipment, C3 for «без…», D1 for difficulty.
const isExtraCuisine = (value: string): value is (typeof EXTRA_SEARCH_CUISINES)[number] =>
  EXTRA_SEARCH_CUISINES.some(item => item === value);

export const useFilterLabel = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as RecipeLocale;
  const { find } = useProductCatalogue();

  const withoutLabel = useCallback(
    (chip: NegativeChip): string =>
      chip.startsWith('custom:')
        ? t('discover.mood.negative.custom', { name: chip.slice('custom:'.length) })
        : t(`discover.mood.negative.${chip.replace(':', '_')}` as 'discover.mood.negative.noMeat'),
    [t],
  );

  const productName = useCallback(
    (id: string): string => find(id)?.names[locale] ?? id,
    [find, locale],
  );

  const label = useCallback(
    ({ filter, value }: ActiveFilter): string => {
      switch (filter) {
        case 'time':
          return t('discover.time.upTo', { minutes: Number(value) });
        case 'difficulty':
          return t(`recipe.difficulty.${value}` as 'recipe.difficulty.easy');
        case 'servings':
          return t('search.chip.servings', { count: Number(value) });
        case 'cuisine':
          return isExtraCuisine(value)
            ? t(`search.cuisines.${value}`)
            : t(`entry.tastes.options.${value}` as 'entry.tastes.options.oven');
        case 'diet':
        case 'equipment':
          return t(`entry.tastes.options.${value}` as 'entry.tastes.options.oven');
        case 'dish_type':
          return t(`search.dishTypes.${value}` as 'search.dishTypes.breakfast');
        case 'without':
          return withoutLabel(value as NegativeChip);
        case 'without_product':
          return t('search.withoutProduct', { name: productName(value) });
      }
    },
    [t, withoutLabel, productName],
  );

  return { label, withoutLabel, productName };
};
