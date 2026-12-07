import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { DurationSheetProps } from './types';

export const DURATION_SHEET = 'sheet_step_duration';

const SECONDS_IN_MINUTE = 60;

const digits = (text: string) => text.replace(/\D/g, '');

// E4 «Тривалість»: minutes and seconds, or «Без таймера».
export const DurationSheet = ({ isOpen, durationSec, onSet, onDismiss }: DurationSheetProps) => {
  const { t } = useTranslation();
  const [minutes, setMinutes] = useState('');
  const [seconds, setSeconds] = useState('');

  const [wasOpen, setWasOpen] = useState(false);

  // Each opening starts from the step's duration.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setMinutes(durationSec ? String(Math.floor(durationSec / SECONDS_IN_MINUTE)) : '');
      setSeconds(durationSec ? String(durationSec % SECONDS_IN_MINUTE) : '');
    }
  }

  const total =
    Number(minutes || 0) * SECONDS_IN_MINUTE +
    Math.min(Number(seconds || 0), SECONDS_IN_MINUTE - 1);

  return (
    <BottomSheet code={DURATION_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="duration-sheet">
        <StyledText variant="titleMd" accessibilityRole="header">
          {t('editor.stepsScreen.duration')}
        </StyledText>
        <View style={styles.row}>
          <View style={styles.field}>
            <TextInputField
              label={t('editor.stepsScreen.minutes')}
              placeholder={t('editor.stepsScreen.zero')}
              value={minutes}
              onChangeText={text => setMinutes(digits(text))}
              keyboardType="number-pad"
              maxLength={3}
              testID="duration-minutes"
            />
          </View>
          <View style={styles.field}>
            <TextInputField
              label={t('editor.stepsScreen.seconds')}
              placeholder={t('editor.stepsScreen.zero')}
              value={seconds}
              onChangeText={text => setSeconds(digits(text))}
              keyboardType="number-pad"
              maxLength={2}
              testID="duration-seconds"
            />
          </View>
        </View>
        <Button
          label={t('editor.stepsScreen.durationSet')}
          onPress={() => onSet(total)}
          isDisabled={total <= 0}
          testID="duration-set"
        />
        <Button
          label={t('editor.stepsScreen.noTimer')}
          variant="ghost"
          onPress={() => onSet(undefined)}
          testID="duration-none"
        />
      </View>
    </BottomSheet>
  );
};
