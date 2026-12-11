import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { STEP_TIMER_PRESETS_SEC } from '~/domain/cooking/quickTimer';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { ListItem } from '~/shared/ui/components/ListItem';
import { StyledText } from '~/shared/ui/components/StyledText';
import { Toggle } from '~/shared/ui/components/Toggle';
import { TimerDurationPicker } from '~/widgets/TimerDurationPicker';

import styles from './styles';
import type { ConfirmFieldSheetProps } from './types';

export const CONFIRM_FIELD_SHEET = 'sheet_review_field';

const ignorePreset = () => undefined;

// E7 · the small window over a highlighted value: keep it or correct it, then «Гаразд». A timer
// has the «Таймер» switch: off leaves the step without one, on shows the time as F10 does.
export const ConfirmFieldSheet = ({
  isOpen,
  valueText,
  note,
  isDuration,
  durationSec,
  onConfirm,
  onDismiss,
}: ConfirmFieldSheetProps) => {
  const { t } = useTranslation();
  const [hasTimer, setHasTimer] = useState(false);
  const [time, setTime] = useState(0);

  const [wasOpen, setWasOpen] = useState(false);

  // Each opening starts from what the planner set.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setHasTimer(Boolean(durationSec));
      setTime(durationSec ?? 0);
    }
  }

  const isValid = !isDuration || !hasTimer || time > 0;

  const confirm = () => {
    if (!isDuration) onConfirm(undefined);
    else onConfirm(hasTimer ? time : undefined);
  };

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
        {isDuration && (
          <ListItem
            title={t('editor.review.timer')}
            hasDivider={false}
            trailing={
              <Toggle
                isOn={hasTimer}
                onToggle={setHasTimer}
                accessibilityLabel={t('editor.review.timer')}
                testID="confirm-field-timer"
              />
            }
          />
        )}
        {isDuration && hasTimer && (
          <TimerDurationPicker
            presets={STEP_TIMER_PRESETS_SEC}
            durationSec={time}
            onChange={setTime}
            onPresetTap={ignorePreset}
            testID="confirm-field-time"
          />
        )}
        <Button
          label={t('editor.review.ok')}
          onPress={confirm}
          isDisabled={!isValid}
          testID="confirm-field-ok"
        />
      </View>
    </BottomSheet>
  );
};
