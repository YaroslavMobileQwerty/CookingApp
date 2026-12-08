import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { TextInputField } from '~/shared/ui/components/TextInputField';

import styles from './styles';
import type { ConfirmFieldSheetProps } from './types';

export const CONFIRM_FIELD_SHEET = 'sheet_review_field';

// E7 · the small window over a highlighted value: keep it or correct it, then «Гаразд».
export const ConfirmFieldSheet = ({
  isOpen,
  valueText,
  note,
  minutes,
  onConfirm,
  onDismiss,
}: ConfirmFieldSheetProps) => {
  const { t } = useTranslation();
  const [text, setText] = useState('');

  const [wasOpen, setWasOpen] = useState(false);

  // Each opening starts from the value the planner set.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) setText(minutes === undefined ? '' : String(minutes));
  }

  const corrected = Number(text);
  const isValid = minutes === undefined || (text.length > 0 && corrected > 0);

  return (
    <BottomSheet code={CONFIRM_FIELD_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="confirm-field-sheet">
        <View style={styles.title}>
          <StyledText variant="titleMd" accessibilityRole="header">
            {valueText}
          </StyledText>
        </View>
        {note && (
          <StyledText variant="body" secondary>
            {note}
          </StyledText>
        )}
        {minutes !== undefined && (
          <TextInputField
            label={t('editor.stepsScreen.minutes')}
            placeholder={t('editor.stepsScreen.zero')}
            value={text}
            onChangeText={value => setText(value.replace(/\D/g, ''))}
            keyboardType="number-pad"
            maxLength={3}
            testID="confirm-field-minutes"
          />
        )}
        <Button
          label={t('editor.review.ok')}
          onPress={() => onConfirm(minutes === undefined ? undefined : corrected)}
          isDisabled={!isValid}
          testID="confirm-field-ok"
        />
      </View>
    </BottomSheet>
  );
};
