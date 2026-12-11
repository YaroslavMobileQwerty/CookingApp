import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { processGroup } from '~/domain/cooking/process';
import { canStartQuickTimer, STEP_TIMER_PRESETS_SEC } from '~/domain/cooking/quickTimer';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { TimerDurationPicker } from '~/widgets/TimerDurationPicker';

import styles from './styles';
import type { StepTimerSheetProps } from './types';

export const STEP_TIMER_SHEET = 'sheet_step_timer';

// F2 · «+» біля блоку таймерів (docs/06-interactions/F-cooking.md, макет «Шторка А»): the process
// and the name come from the step on screen; only the time is set.
export const StepTimerSheet = ({
  isOpen,
  target,
  onPresetTap,
  onStart,
  onDismiss,
}: StepTimerSheetProps) => {
  const { t } = useTranslation();
  const [durationSec, setDurationSec] = useState(target?.durationSec ?? 0);
  const [openedFor, setOpenedFor] = useState<string | null>(null);

  // Every opening starts on the step's own time, or on nothing.
  const openKey = isOpen && target ? target.stepId : null;
  if (openKey !== openedFor) {
    setOpenedFor(openKey);
    if (openKey) setDurationSec(target?.durationSec ?? 0);
  }

  const canStart = canStartQuickTimer(durationSec);

  return (
    <BottomSheet code={STEP_TIMER_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      {target && (
        <View style={styles.content} testID="step-timer-sheet">
          <View style={styles.header}>
            <ProcessIcon process={processGroup(target.process)} testID="step-timer-icon" />
            <View style={styles.name}>
              <StyledText variant="titleMd" accent accessibilityRole="header">
                {target.title}
              </StyledText>
              <StyledText variant="caption" secondary>
                {target.caption}
              </StyledText>
            </View>
          </View>
          <TimerDurationPicker
            presets={STEP_TIMER_PRESETS_SEC}
            durationSec={durationSec}
            onChange={setDurationSec}
            onPresetTap={onPresetTap}
            testID="step-timer"
          />
          <View style={styles.actions}>
            <Button
              label={t('cooking.quickTimer.start')}
              icon="timer"
              onPress={() => canStart && onStart(durationSec)}
              isDisabled={!canStart}
              testID="step-timer-start"
            />
          </View>
        </View>
      )}
    </BottomSheet>
  );
};
