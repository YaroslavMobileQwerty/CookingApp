import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { formatClock } from '~/domain/cooking/timers';
import { usePressed } from '~/shared/hooks/usePressed';
import { Icon } from '~/shared/ui/icons/Icon';
import { RingProgress } from '~/shared/ui/components/RingProgress';
import { StyledText } from '~/shared/ui/components/StyledText';
import { ProcessIcon } from '~/widgets/ProcessIcon';

import styles from './styles';
import type { TimerChipProps } from './types';

const ICON_SHARE = 0.7;

// The collapsed timer, a «таблетка» 44 pt high (F2 · «Блок таймерів»): a small ring with the
// process icon, then the state (time, «пора!» or «готово») over the label.
export const TimerChip = ({ timer, onPress, onLongPress, compact, testID }: TimerChipProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const ring = theme.metrics.timerChipRing;
  const inner = theme.metrics.timerChipInner;
  const isRinging = timer.status === 'ringing';
  const clock = formatClock(timer.remainingSec);
  const timeVariant = compact ? 'timerXs' : 'timerSm';

  const accessibilityLabel =
    timer.status === 'running'
      ? t('cooking.timers.running', { label: timer.label, time: clock })
      : isRinging
        ? t('cooking.timers.ringing', { label: timer.label, call: timer.call })
        : t('cooking.timers.done', { label: timer.label });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      hitSlop={theme.hitSlop.sm}
      style={[styles.chip, isRinging && styles.ringing(timer.ink), isPressed && styles.pressed]}
      testID={testID}
    >
      {timer.status === 'done' ? (
        <View style={styles.done}>
          <Icon name="check" size={inner * ICON_SHARE} intent="onAccent" />
        </View>
      ) : (
        <RingProgress
          progress={isRinging ? 0 : timer.progress}
          size={ring}
          thickness={(ring - inner) / 2}
          ink={timer.ink}
        >
          <ProcessIcon process={timer.process} size={inner * ICON_SHARE} ink={timer.ink} />
        </RingProgress>
      )}
      <View style={styles.lines}>
        {timer.status === 'running' && (
          <StyledText variant={timeVariant} numberOfLines={1}>
            {clock}
          </StyledText>
        )}
        {isRinging && (
          <StyledText variant={timeVariant} onAccent numberOfLines={1}>
            {t('cooking.ring.chip')}
          </StyledText>
        )}
        {timer.status === 'done' && (
          <StyledText variant={timeVariant} success numberOfLines={1}>
            {t('cooking.ring.done')}
          </StyledText>
        )}
        <StyledText
          variant="noteXs"
          ink={isRinging ? undefined : timer.ink}
          onAccent={isRinging}
          numberOfLines={1}
        >
          {timer.hint && !isRinging ? timer.hint : timer.label}
        </StyledText>
      </View>
    </Pressable>
  );
};
