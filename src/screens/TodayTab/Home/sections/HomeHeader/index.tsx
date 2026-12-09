import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { StyledText } from '~/shared/ui/components/StyledText';
import { BellButton } from '~/widgets/BellButton';

import styles from './styles';
import type { HomeHeaderProps } from './types';

// B1 · «Шапка»: the greeting and the date are not pressable; the bell opens I4, with a dot while
// something is unread. Without the community there is no bell.
export const HomeHeader = ({ greeting, date, hasUnread, onNotifications }: HomeHeaderProps) => {
  const { t } = useTranslation();

  return (
    <View style={styles.header}>
      <View style={styles.lines}>
        <StyledText variant="heading" accessibilityRole="header">
          {greeting}
        </StyledText>
        <StyledText variant="meta" secondary>
          {date}
        </StyledText>
      </View>
      {onNotifications && (
        <BellButton
          hasUnread={hasUnread}
          label={t('home.notifications')}
          unreadLabel={t('profile.a11y.notificationsUnread')}
          onPress={onNotifications}
          testID="home-notifications"
        />
      )}
    </View>
  );
};
