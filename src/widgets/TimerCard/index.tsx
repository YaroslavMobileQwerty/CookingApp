import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { RINGING_PULSE_MS } from '~/domain/cooking/constants';
import { formatClock, formatOverdue } from '~/domain/cooking/timers';
import { usePressed } from '~/shared/hooks/usePressed';
import { Icon } from '~/shared/ui/icons/Icon';
import { RingProgress } from '~/shared/ui/components/RingProgress';
import { StyledText } from '~/shared/ui/components/StyledText';
import { loopEasing, useReduceMotion } from '~/shared/ui/motion';
import { ProcessAnimation } from '~/widgets/ProcessAnimation';

import styles, { ringThickness } from './styles';
import type { TimerCardProps } from './types';

// The pulse of a ringing card (F-cooking.md, «Період пульсації»).
const PULSE_SCALE = 1.05;
// The process icon inside the ring, as in the mock-up.
const ICON_SHARE = 0.62;

// The round timer of the expanded block (F2, F4): running, ringing (a button in its dish's ink
// that pulses) or done (a green check). The screen decides what a press does.
export const TimerCard = ({ timer, onPress, onLongPress, testID }: TimerCardProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const isReducedMotion = useReduceMotion();
  const scale = useSharedValue(1);
  const isRinging = timer.status === 'ringing';
  const ring = theme.metrics.timerRing;
  const inner = theme.metrics.timerRingInner;

  useEffect(() => {
    cancelAnimation(scale);
    scale.value = 1;
    if (!isRinging || isReducedMotion) return;
    scale.value = withRepeat(
      withSequence(
        withTiming(PULSE_SCALE, { duration: RINGING_PULSE_MS / 2, ...loopEasing }),
        withTiming(1, { duration: RINGING_PULSE_MS / 2, ...loopEasing }),
      ),
      -1,
    );
  }, [isRinging, isReducedMotion, scale]);

  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const clock = formatClock(timer.remainingSec);
  const accessibilityLabel =
    timer.status === 'running'
      ? t('cooking.timers.running', { label: timer.label, time: clock })
      : timer.status === 'ringing'
        ? t('cooking.timers.ringing', { label: timer.label, call: timer.call })
        : t('cooking.timers.done', { label: timer.label });

  return (
    <Animated.View style={[styles.card, isRinging && styles.ringing(timer.ink), pulseStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={[styles.content, isPressed && styles.pressed]}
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
            thickness={ringThickness(ring, inner)}
            ink={timer.ink}
          >
            <ProcessAnimation
              process={timer.process}
              state={isRinging || timer.hint ? 'attention' : 'running'}
              size={inner * ICON_SHARE}
              ink={timer.ink}
            />
          </RingProgress>
        )}
        <View style={styles.status}>
          {timer.status === 'running' && <StyledText variant="timerLg">{clock}</StyledText>}
          {isRinging && (
            <StyledText variant="buttonSm" onAccent isCentered numberOfLines={1}>
              {timer.call}
            </StyledText>
          )}
          {timer.status === 'done' && (
            <StyledText variant="buttonSm" success>
              {t('cooking.ring.done')}
            </StyledText>
          )}
        </View>
        <StyledText
          variant="noteSm"
          ink={isRinging ? undefined : timer.ink}
          onAccent={isRinging}
          isCentered
          numberOfLines={1}
        >
          {timer.label}
        </StyledText>
        {isRinging && timer.overdueSec > 0 && (
          <StyledText variant="meta" onAccent>
            {t('cooking.timers.overdue', { time: formatOverdue(timer.overdueSec) })}
          </StyledText>
        )}
        {!isRinging && timer.hint && (
          <StyledText variant="noteXs" accent isCentered numberOfLines={1}>
            {timer.hint}
          </StyledText>
        )}
      </Pressable>
    </Animated.View>
  );
};
