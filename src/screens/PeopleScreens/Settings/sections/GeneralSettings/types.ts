import type { UnitSystem } from '~/domain/tastes/options';

export interface GeneralSettingsProps {
  units: UnitSystem;
  languageName: string;
  onUnitsChange: (units: UnitSystem) => void;
  onLanguage: () => void;
}
