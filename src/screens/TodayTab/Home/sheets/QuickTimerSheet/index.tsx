import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { processGroup } from '~/domain/cooking/process';
import {
  canStartQuickTimer,
  QUICK_TIMER_DEFAULT_PROCESS,
  QUICK_TIMER_PROCESSES,
  type QuickTimerProcess,
  QUICK_TIMER_PRESETS_SEC,
} from '~/domain/cooking/quickTimer';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Chip } from '~/shared/ui/components/Chip';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessIcon } from '~/widgets/ProcessIcon';
import { TimerDurationPicker } from '~/widgets/TimerDurationPicker';

import styles from './styles';
import type { QuickTimerSheetProps } from './types';

export const QUICK_TIMER_SHEET = 'sheet_quick_timer';

// F10 · Швидкий таймер (docs/06-interactions/F-cooking.md): process, time, «Запустити». The
// timer is named after its process.
export const QuickTimerSheet = ({
  isOpen,
  onProcessSelect,
  onPresetTap,
  onStart,
  onDismiss,
}: QuickTimerSheetProps) => {
  const { t } = useTranslation();
  const [process, setProcess] = useState<QuickTimerProcess>(QUICK_TIMER_DEFAULT_PROCESS);
  const [durationSec, setDurationSec] = useState(0);
  const [wasOpen, setWasOpen] = useState(isOpen);

  // Every opening starts afresh: «інше», no time.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setProcess(QUICK_TIMER_DEFAULT_PROCESS);
      setDurationSec(0);
    }
  }

  const processLabel = t(`cooking.quickTimer.process.${process}`);
  const canStart = canStartQuickTimer(durationSec);

  const selectProcess = (next: QuickTimerProcess) => {
    setProcess(next);
    onProcessSelect(next);
  };

  const start = () => {
    if (!canStart) return;
    onStart({ process, label: processLabel, durationSec });
  };

  return (
    <BottomSheet code={QUICK_TIMER_SHEET} isOpen={isOpen} onDismiss={onDismiss} hasCloseButton>
      <View style={styles.content} testID="quick-timer-sheet">
        <View style={styles.header}>
          <ProcessIcon process={processGroup(process)} testID="quick-timer-icon" />
          <StyledText variant="titleMd" accessibilityRole="header">
            {t('cooking.quickTimer.title')}
          </StyledText>
        </View>
        <View style={styles.chips}>
          {QUICK_TIMER_PROCESSES.map(item => (
            <Chip
              key={item}
              label={t(`cooking.quickTimer.process.${item}`)}
              isSelected={item === process}
              onPress={() => selectProcess(item)}
              testID={`quick-timer-process-${item}`}
            />
          ))}
        </View>
        <TimerDurationPicker
          presets={QUICK_TIMER_PRESETS_SEC}
          durationSec={durationSec}
          onChange={setDurationSec}
          onPresetTap={onPresetTap}
          testID="quick-timer"
        />
        <View style={styles.actions}>
          <Button
            label={t('cooking.quickTimer.start')}
            icon="timer"
            onPress={start}
            isDisabled={!canStart}
            testID="quick-timer-start"
          />
        </View>
      </View>
    </BottomSheet>
  );
};
