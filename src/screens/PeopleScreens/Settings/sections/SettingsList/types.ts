import type { UnitSystem } from '~/domain/tastes/options';

export interface SettingsListProps {
  // The email or linked sign-ins of a signed-in person; none for a guest.
  accountSubtitle?: string;
  units: UnitSystem;
  languageName: string;
  onAccount: () => void;
  onTastes: () => void;
  onUnitsChange: (units: UnitSystem) => void;
  onLanguage: () => void;
  onSubscription: () => void;
}
