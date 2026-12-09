import type { IconName } from '~/shared/ui/icons/glyphs';

// The groups of I5 as the profile lists them; each opens its own screen.
export type SettingsGroup =
  'account' | 'tastes' | 'cooking' | 'notifications' | 'general' | 'subscription';

export interface SettingsGroupRow {
  group: SettingsGroup;
  icon: IconName;
  title: string;
  subtitle?: string;
}

export interface SettingsGroupsProps {
  rows: readonly SettingsGroupRow[];
  onOpen: (group: SettingsGroup) => void;
}
