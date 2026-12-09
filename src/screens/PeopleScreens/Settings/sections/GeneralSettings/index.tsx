import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { UNIT_SYSTEMS } from '~/domain/tastes/options';
import { ListItem } from '~/shared/ui/components/ListItem';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { GeneralSettingsProps } from './types';

// I5 · «Одиниці та мова»: the unit system and the language of the app.
export const GeneralSettings = ({
  units,
  languageName,
  onUnitsChange,
  onLanguage,
}: GeneralSettingsProps) => {
  const { t } = useTranslation();

  return (
    <View>
      <View style={styles.units}>
        <StyledText variant="body">{t('settings.units')}</StyledText>
        <SegmentedControl
          options={UNIT_SYSTEMS.map(system => ({
            value: system,
            label: t(`entry.tastes.units.${system}`),
          }))}
          selectedValue={units}
          onChange={onUnitsChange}
          tone="accent"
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
    </View>
  );
};
