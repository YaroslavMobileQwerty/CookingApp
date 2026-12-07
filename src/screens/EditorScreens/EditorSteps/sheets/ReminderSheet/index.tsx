import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Stepper } from '~/shared/ui/components/Stepper';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { ReminderSheetProps } from './types';

export const REMINDER_SHEET = 'sheet_step_reminder';

const SECONDS_IN_MINUTE = 60;
const MIN_EVERY_MIN = 1;
const MAX_EVERY_MIN = 60;
const DEFAULT_EVERY_MIN = 5;
// The reminder text is as short as a timer label.
const MAX_TEXT = 40;

// E4 «Нагадування»: «кожні N хв» and the text («помішай»). «Без нагадування» is unconfirmed: the
// table has no way to remove a reminder (docs/owner-questions.md).
export const ReminderSheet = ({ isOpen, reminder, onSet, onDismiss }: ReminderSheetProps) => {
  const { t } = useTranslation();
  const [everyMin, setEveryMin] = useState(DEFAULT_EVERY_MIN);
  const [text, setText] = useState('');

  const [wasOpen, setWasOpen] = useState(false);

  // Each opening starts from the step's reminder.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setEveryMin(reminder ? Math.round(reminder.everySec / SECONDS_IN_MINUTE) : DEFAULT_EVERY_MIN);
      setText(reminder?.text ?? '');
    }
  }

  return (
    <BottomSheet code={REMINDER_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="reminder-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.stepsScreen.reminders')}
        </StyledText>
        <View style={styles.row}>
          <View style={styles.field}>
            <StyledText variant="bodyLg">{t('editor.stepsScreen.every')}</StyledText>
          </View>
          <Stepper
            value={String(everyMin)}
            caption={t('editor.stepsScreen.minutesShort')}
            onDecrease={() => setEveryMin(value => Math.max(MIN_EVERY_MIN, value - 1))}
            onIncrease={() => setEveryMin(value => Math.min(MAX_EVERY_MIN, value + 1))}
            canDecrease={everyMin > MIN_EVERY_MIN}
            canIncrease={everyMin < MAX_EVERY_MIN}
            testID="reminder-every"
          />
        </View>
        <TextInputField
          label={t('editor.stepsScreen.reminderText')}
          placeholder={t('editor.stepsScreen.reminderPlaceholder')}
          value={text}
          onChangeText={setText}
          maxLength={MAX_TEXT}
          testID="reminder-text"
        />
        <Button
          label={t('editor.stepsScreen.durationSet')}
          onPress={() => onSet({ everySec: everyMin * SECONDS_IN_MINUTE, text: text.trim() })}
          isDisabled={text.trim().length === 0}
          testID="reminder-set"
        />
        {reminder && (
          <Button
            label={t('editor.stepsScreen.noReminder')}
            variant="ghost"
            onPress={() => onSet(undefined)}
            testID="reminder-none"
          />
        )}
      </View>
    </BottomSheet>
  );
};
