import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessIcon } from '~/widgets/ProcessIcon';

import styles from './styles';
import type { NotificationsPrimerSheetProps } from './types';

export const NOTIFICATIONS_PRIMER_SHEET = 'sheet_notifications_primer';

// A5 · Дозвіл на сповіщення (docs/06-interactions/A-entry.md): why the app asks, with a sample
// of the notification a timer sends, before the system question.
export const NotificationsPrimerSheet = ({
  isOpen,
  isBlocked,
  dateText,
  timeText,
  onEnable,
  onOpenSettings,
  onNotNow,
  onDismiss,
}: NotificationsPrimerSheetProps) => {
  const { t } = useTranslation();

  return (
    <BottomSheet code={NOTIFICATIONS_PRIMER_SHEET} isOpen={isOpen} onDismiss={onDismiss}>
      <View style={styles.content}>
        {/* The sample is an illustration: one image for screen readers, nothing to press. */}
        <View
          style={styles.lockScreen}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`${t('notificationsPrimer.sample.title')}. ${t('notificationsPrimer.sample.body')}`}
          testID="notifications-primer-sample"
        >
          <StyledText variant="caption" onAccent>
            {dateText}
          </StyledText>
          <StyledText variant="primerClock" onAccent>
            {timeText}
          </StyledText>
          <View style={styles.notification}>
            <View style={styles.appIcon}>
              <ProcessIcon process="pot" tone="onAccent" />
            </View>
            <View style={styles.notificationText}>
              <View style={styles.notificationHeader}>
                <StyledText variant="meta" secondary>
                  {t('notificationsPrimer.sample.app')}
                </StyledText>
                <StyledText variant="meta" secondary>
                  {t('notificationsPrimer.sample.now')}
                </StyledText>
              </View>
              <StyledText variant="bodySm" bold>
                {t('notificationsPrimer.sample.title')}
              </StyledText>
              <StyledText variant="meta" numberOfLines={1}>
                {t('notificationsPrimer.sample.body')}
              </StyledText>
              <View style={styles.notificationActions}>
                <View style={styles.notificationAction}>
                  <StyledText variant="meta" bold>
                    {t('notificationsPrimer.sample.done')}
                  </StyledText>
                </View>
                <View style={styles.notificationAction}>
                  <StyledText variant="meta" bold>
                    {t('notificationsPrimer.sample.plusMinute')}
                  </StyledText>
                </View>
              </View>
            </View>
          </View>
        </View>
        <StyledText variant="titleLg" accent accessibilityRole="header">
          {t('notificationsPrimer.title')}
        </StyledText>
        <StyledText variant="bodyLg">{t('notificationsPrimer.body')}</StyledText>
        <View style={styles.actions}>
          {isBlocked ? (
            <Button
              label={t('notificationsPrimer.openSettings')}
              onPress={onOpenSettings}
              testID="notifications-primer-settings"
            />
          ) : (
            <Button
              label={t('notificationsPrimer.enable')}
              onPress={onEnable}
              testID="notifications-primer-enable"
            />
          )}
          <Button
            label={t('notificationsPrimer.notNow')}
            variant="ghost"
            onPress={onNotNow}
            testID="notifications-primer-not-now"
          />
        </View>
      </View>
    </BottomSheet>
  );
};
