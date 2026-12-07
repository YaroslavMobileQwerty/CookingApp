import type { ProcessGroup } from '~/domain/cooking/process';
import type { CookingSettingKey, CookingSettings } from '~/domain/cooking/settings';

export interface CookingSettingsProps {
  settings: CookingSettings;
  onChange: (key: CookingSettingKey, value: boolean) => void;
  onProcessSoundChange: (group: ProcessGroup, value: boolean) => void;
}
