import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { Ingredient } from '~/domain/recipe/types';
import { formatQuantity } from '~/domain/units/format';
import { toImperial } from '~/domain/units/imperial';
import { useUnitSystem } from '~/shared/hooks/useUnitSystem';

// Formatting shared by cooking, prep and the recipe page: an ingredient with its amount
// («шпинат · 20 г», or «шпинат · 0.5 oz» in imperial units), a duration («1 хв», «1 год 5 хв»)
// and a clock time («19:25»).
export const useCookingFormat = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const units = useUnitSystem();

  const quantity = useCallback(
    (ingredient: Pick<Ingredient, 'amount' | 'unit'>): string => {
      const shown = units === 'imperial' ? toImperial(ingredient) : ingredient;
      const formatted = formatQuantity(shown, locale);
      const unit = t(`units.${formatted.unit}`, { count: formatted.count });
      return formatted.amount === null
        ? unit
        : t('cooking.quantity', { amount: formatted.amount, unit });
    },
    [t, locale, units],
  );

  const ingredient = useCallback(
    (item: Ingredient): string =>
      t('cooking.ingredient', { name: item.name, quantity: quantity(item) }),
    [t, quantity],
  );

  const duration = useCallback(
    (totalSec: number): string => {
      if (totalSec < 60)
        return t('cooking.duration.sec', { count: Math.max(0, Math.round(totalSec)) });
      const minutesTotal = Math.round(totalSec / 60);
      const hours = Math.floor(minutesTotal / 60);
      const minutes = minutesTotal % 60;
      if (hours === 0) return t('cooking.duration.min', { count: minutes });
      if (minutes === 0) return t('cooking.duration.hour', { count: hours });
      return t('cooking.duration.hourMin', { hours, minutes });
    },
    [t],
  );

  // One formatter per locale: building it is slow on Hermes for Android, and F2 asks every second.
  const clockFormat = useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }),
    [locale],
  );
  const clockTime = useCallback(
    (at: number): string => clockFormat.format(new Date(at)),
    [clockFormat],
  );

  return { quantity, ingredient, duration, clockTime };
};
