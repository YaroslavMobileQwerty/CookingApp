import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PROCESS_GROUPS } from '~/domain/cooking/process';
import type { CookingSettingKey } from '~/domain/cooking/settings';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Toggle } from '~/shared/ui/components/Toggle';

import styles from './styles';
import type { CookingSettingsProps } from './types';

const AFTER_SOUND: CookingSettingKey[] = ['repeatAlarm', 'soundInSilent', 'vibration', 'keepAwake'];

// I5 · the timer switches: «Звук таймерів», «Звуки за процесами», «Повторювати, доки не
// підтверджу», «Звук у беззвучному режимі», «Вібрація», «Не гасити екран під час готування».
export const CookingSettings = ({
  settings,
  onChange,
  onProcessSoundChange,
}: CookingSettingsProps) => {
  const { t } = useTranslation();
  const [isProcessesOpen, setIsProcessesOpen] = useState(false);

  const toggleRow = (key: CookingSettingKey, hasDivider = true) => (
    <ListItem
      key={key}
      title={t(`settings.cooking.${key}`)}
      hasDivider={hasDivider}
      trailing={
        <Toggle
          isOn={settings[key]}
          onToggle={value => onChange(key, value)}
          accessibilityLabel={t(`settings.cooking.${key}`)}
          testID={`settings-${key}`}
        />
      }
    />
  );

  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <StyledText variant="overline" secondary accessibilityRole="header">
          {t('settings.cooking.title')}
        </StyledText>
      </View>
      {toggleRow('timerSound', false)}
      {settings.timerSound && (
        <ListItem
          title={t('settings.cooking.processSounds')}
          onPress={() => setIsProcessesOpen(open => !open)}
          hasDivider
          testID="settings-processSounds"
        />
      )}
      {settings.timerSound && isProcessesOpen && (
        <View style={styles.processes}>
          {PROCESS_GROUPS.map(group => (
            <ListItem
              key={group}
              title={t(`settings.cooking.processes.${group}`)}
              hasDivider
              trailing={
                <Toggle
                  isOn={settings.processSounds[group]}
                  onToggle={value => onProcessSoundChange(group, value)}
                  accessibilityLabel={t(`settings.cooking.processes.${group}`)}
                  testID={`settings-process-${group}`}
                />
              }
            />
          ))}
        </View>
      )}
      {AFTER_SOUND.map(key => toggleRow(key))}
    </View>
  );
};
