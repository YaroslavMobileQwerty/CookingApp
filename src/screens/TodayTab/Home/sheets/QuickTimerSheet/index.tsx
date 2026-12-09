import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { processGroup } from '~/domain/cooking/process';
import {
  canStartQuickTimer,
  QUICK_TIMER_DEFAULT_PROCESS,
  QUICK_TIMER_MINUTES,
  QUICK_TIMER_PRESETS_SEC,
  QUICK_TIMER_PROCESSES,
  QUICK_TIMER_SECONDS,
  type QuickTimerProcess,
  setDurationPart,
  splitDuration,
} from '~/domain/cooking/quickTimer';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { BottomSheet } from '~/shared/ui/components/BottomSheet';
import { Button } from '~/shared/ui/components/Button';
import { Chip } from '~/shared/ui/components/Chip';
import { StyledText } from '~/shared/ui/components/StyledText';
import { WheelPicker } from '~/shared/ui/components/WheelPicker';
import { ProcessIcon } from '~/widgets/ProcessIcon';

import styles from './styles';
import type { QuickTimerSheetProps } from './types';

export const QUICK_TIMER_SHEET = 'sheet_quick_timer';

const pad = (value: number) => String(value).padStart(2, '0');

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
  const format = useCookingFormat();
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

  const minuteOptions = useMemo(
    () =>
      QUICK_TIMER_MINUTES.map(count => ({
        value: count,
        label: String(count),
        accessibilityLabel: t('cooking.duration.min', { count }),
      })),
    [t],
  );
  const secondOptions = useMemo(
    () =>
      QUICK_TIMER_SECONDS.map(count => ({
        value: count,
        label: pad(count),
        accessibilityLabel: t('cooking.duration.sec', { count }),
      })),
    [t],
  );

  const processLabel = t(`cooking.quickTimer.process.${process}`);
  const { minutes, seconds } = splitDuration(durationSec);
  const canStart = canStartQuickTimer(durationSec);

  const selectProcess = (next: QuickTimerProcess) => {
    setProcess(next);
    onProcessSelect(next);
  };

  const tapPreset = (sec: number) => {
    setDurationSec(sec);
    onPresetTap(sec);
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
        <View style={styles.chips}>
          {QUICK_TIMER_PRESETS_SEC.map(sec => (
            <Chip
              key={sec}
              label={format.duration(sec)}
              isSelected={sec === durationSec}
              onPress={() => tapPreset(sec)}
              testID={`quick-timer-preset-${sec}`}
            />
          ))}
        </View>
        <View style={styles.time}>
          <WheelPicker
            options={minuteOptions}
            value={minutes}
            onChange={value => setDurationSec(total => setDurationPart(total, 'min', value))}
            label={t('cooking.quickTimer.minutes')}
            caption={t('cooking.quickTimer.minutes')}
            testID="quick-timer-minutes"
          />
          <WheelPicker
            options={secondOptions}
            value={seconds}
            onChange={value => setDurationSec(total => setDurationPart(total, 'sec', value))}
            label={t('cooking.quickTimer.seconds')}
            caption={t('cooking.quickTimer.seconds')}
            testID="quick-timer-seconds"
          />
        </View>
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
