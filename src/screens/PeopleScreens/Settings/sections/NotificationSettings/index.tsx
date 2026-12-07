import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '~/shared/ui/components/Button';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Toggle } from '~/shared/ui/components/Toggle';

import styles from './styles';
import type { CommunityNotificationKey, NotificationSettingsProps } from './types';

const COMMUNITY_ROWS = [
  { key: 'notifyComments', label: 'settings.notifications.comments' },
  { key: 'notifyFriends', label: 'settings.notifications.friends' },
] as const satisfies readonly { key: CommunityNotificationKey; label: string }[];

// I5 · «Сповіщення»: timers and reminders, comments and questions, friends. Without the system
// permission, «Увімкнути» comes first.
export const NotificationSettings = ({
  timerNotifications,
  onTimerNotificationsChange,
  community,
  onCommunityChange,
  isSystemOff,
  onEnable,
}: NotificationSettingsProps) => {
  const { t } = useTranslation();

  return (
    <View>
      {isSystemOff && (
        <View style={styles.system}>
          <StyledText variant="meta" secondary>
            {t('settings.notifications.systemOff')}
          </StyledText>
          <Button
            label={t('settings.notifications.enable')}
            size="md"
            icon="bell"
            onPress={onEnable}
            testID="settings-notifications-enable"
          />
        </View>
      )}
      <ListItem
        title={t('settings.cooking.timerNotifications')}
        trailing={
          <Toggle
            isOn={timerNotifications}
            onToggle={onTimerNotificationsChange}
            accessibilityLabel={t('settings.cooking.timerNotifications')}
            testID="settings-timerNotifications"
          />
        }
      />
      {community &&
        COMMUNITY_ROWS.map(row => (
          <ListItem
            key={row.key}
            title={t(row.label)}
            hasDivider
            trailing={
              <Toggle
                isOn={community[row.key]}
                onToggle={value => onCommunityChange(row.key, value)}
                accessibilityLabel={t(row.label)}
                testID={`settings-${row.key}`}
              />
            }
          />
        ))}
    </View>
  );
};
