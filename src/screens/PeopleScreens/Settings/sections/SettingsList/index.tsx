import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { UNIT_SYSTEMS } from '~/domain/tastes/options';
import { ListItem } from '~/shared/ui/components/ListItem';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { SettingsListProps } from './types';

// I5 · Налаштування, the sections built so far (plan 0.7): account, tastes, units, language, subscription.
export const SettingsList = ({
  accountSubtitle,
  units,
  languageName,
  onAccount,
  onTastes,
  onUnitsChange,
  onLanguage,
  onSubscription,
}: SettingsListProps) => {
  const { t } = useTranslation();

  return (
    <View>
      <ListItem
        title={t('settings.account.title')}
        subtitle={accountSubtitle}
        onPress={onAccount}
        testID="settings-account"
      />
      <ListItem
        title={t('settings.tastes')}
        onPress={onTastes}
        hasDivider
        testID="settings-tastes"
      />
      <View style={styles.units}>
        <StyledText variant="body">{t('settings.units')}</StyledText>
        <SegmentedControl
          options={UNIT_SYSTEMS.map(system => ({
            value: system,
            label: t(`entry.tastes.units.${system}`),
          }))}
          selectedValue={units}
          onChange={onUnitsChange}
          testID="settings-units"
        />
      </View>
      <ListItem
        title={t('settings.language')}
        subtitle={languageName}
        onPress={onLanguage}
        hasDivider
        testID="settings-language"
      />
      <ListItem
        title={t('settings.subscription')}
        onPress={onSubscription}
        hasDivider
        testID="settings-subscription"
      />
    </View>
  );
};
