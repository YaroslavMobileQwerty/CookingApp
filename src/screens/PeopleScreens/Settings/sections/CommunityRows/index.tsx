import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListItem } from '~/shared/ui/components/ListItem';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { CommunityRowsProps } from './types';

// I5 · «Акаунт», the community rows: «Нові рецепти бачать» and «Заблоковані».
export const CommunityRows = ({
  visibility,
  onVisibilityChange,
  onBlocked,
}: CommunityRowsProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.section}>
      <View style={styles.visibility}>
        <StyledText variant="body">{t('settings.visibility.title')}</StyledText>
        <SegmentedControl
          options={[
            { value: 'public', label: t('settings.visibility.public') },
            { value: 'private', label: t('settings.visibility.private') },
          ]}
          selectedValue={visibility}
          onChange={onVisibilityChange}
          tone="accent"
          testID="settings-visibility"
        />
      </View>
      <ListItem
        title={t('settings.blocked.title')}
        onPress={onBlocked}
        hasDivider
        testID="settings-blocked"
      />
    </View>
  );
};
