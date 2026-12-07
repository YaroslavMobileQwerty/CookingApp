import { getLocales } from 'expo-localization';

import type { UnitSystem } from '~/domain/tastes/options';
import { unitsForRegion } from '~/domain/tastes/tastes';
import { usePreferencesStore } from '~/shared/store/preferences';

// The units every quantity is shown in (I5 · «Одиниці»): the user's choice from A3 or I5, or the
// device region's system until they choose.
export const useUnitSystem = (): UnitSystem => {
  const chosen = usePreferencesStore(state => state.tastes.units);
  return chosen ?? unitsForRegion(getLocales()[0]?.measurementSystem);
};
