import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ListItem } from '~/shared/ui/components/ListItem';
import { SegmentedControl } from '~/shared/ui/components/SegmentedControl';
import { StyledText } from '~/shared/ui/components/StyledText';

import styles from './styles';
import type { CommunityRowsProps } from './types';

// I5 · «Сповіщення», «Нові рецепти бачать», «Заблоковані».
export const CommunityRows = ({
  isMember,
  visibility,
  onNotifications,
  onVisibilityChange,
  onBlocked,
}: CommunityRowsProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.section}>
      <ListItem
        title={t('settings.notifications.title')}
        onPress={onNotifications}
        testID="settings-notifications"
      />
      {isMember && (
        <View style={styles.visibility}>
          <StyledText variant="body">{t('settings.visibility.title')}</StyledText>
          <SegmentedControl
            options={[
              { value: 'public', label: t('settings.visibility.public') },
              { value: 'private', label: t('settings.visibility.private') },
            ]}
            selectedValue={visibility}
            onChange={onVisibilityChange}
            testID="settings-visibility"
          />
        </View>
      )}
      {isMember && (
        <ListItem
          title={t('settings.blocked.title')}
          onPress={onBlocked}
          hasDivider
          testID="settings-blocked"
        />
      )}
    </View>
  );
};
