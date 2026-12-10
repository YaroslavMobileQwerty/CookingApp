import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  QUICK_TIMER_MINUTES,
  QUICK_TIMER_PRESETS_SEC,
  QUICK_TIMER_SECONDS,
  setDurationPart,
  splitDuration,
} from '~/domain/cooking/quickTimer';
import { useCookingFormat } from '~/shared/hooks/useCookingFormat';
import { Chip } from '~/shared/ui/components/Chip';
import { WheelPicker } from '~/shared/ui/components/WheelPicker';

import styles from './styles';
import type { TimerDurationPickerProps } from './types';

const pad = (value: number) => String(value).padStart(2, '0');

// The time of a timer set by hand (F10 · Швидкий таймер, F2 · «+»): preset chips 1 / 3 / 5 / 10 /
// 15 хв and the minutes and seconds wheels. A chip turns the wheels to its time.
export const TimerDurationPicker = ({
  durationSec,
  onChange,
  onPresetTap,
  testID,
}: TimerDurationPickerProps) => {
  const { t } = useTranslation();
  const format = useCookingFormat();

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

  const { minutes, seconds } = splitDuration(durationSec);

  const tapPreset = (sec: number) => {
    onChange(sec);
    onPresetTap(sec);
  };

  return (
    <View style={styles.content}>
      <View style={styles.chips}>
        {QUICK_TIMER_PRESETS_SEC.map(sec => (
          <Chip
            key={sec}
            label={format.duration(sec)}
            isSelected={sec === durationSec}
            onPress={() => tapPreset(sec)}
            testID={`${testID}-preset-${sec}`}
          />
        ))}
      </View>
      <View style={styles.time}>
        <WheelPicker
          options={minuteOptions}
          value={minutes}
          onChange={value => onChange(setDurationPart(durationSec, 'min', value))}
          label={t('cooking.quickTimer.minutes')}
          caption={t('cooking.quickTimer.minutes')}
          testID={`${testID}-minutes`}
        />
        <WheelPicker
          options={secondOptions}
          value={seconds}
          onChange={value => onChange(setDurationPart(durationSec, 'sec', value))}
          label={t('cooking.quickTimer.seconds')}
          caption={t('cooking.quickTimer.seconds')}
          testID={`${testID}-seconds`}
        />
      </View>
    </View>
  );
};
