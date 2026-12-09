import { memo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { type AccessibilityActionEvent, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import { feedback } from '~/shared/services/haptics';
import { StyledText } from '~/shared/ui/components/StyledText';
import { timing, useReduceMotion } from '~/shared/ui/motion';

import styles, { wheelRowHeight } from './styles';
import type { WheelPickerOption, WheelPickerProps } from './types';

// How far a fling carries the wheel, in seconds of its release speed, before it snaps to a row.
const MOMENTUM_SEC = 0.2;
// Past the first or the last row the wheel follows the finger at this fraction of its travel.
const RUBBER_BAND = 0.3;
// The wheel claims a vertical drag this early, before the bottom sheet around it does.
const ACTIVE_OFFSET_PT = 4;

const nearestIndex = (options: readonly WheelPickerOption[], value: number): number =>
  options.reduce(
    (best, option, index) =>
      Math.abs(option.value - value) < Math.abs((options[best]?.value ?? value) - value)
        ? index
        : best,
    0,
  );

const clamp = (value: number, min: number, max: number): number => {
  'worklet';
  return Math.min(max, Math.max(min, value));
};

const WheelRow = ({ label }: { label: string }) => (
  <View style={styles.item}>
    <StyledText variant="timerLg">{label}</StyledText>
  </View>
);
const Row = memo(WheelRow);

// «Коліщата»: a vertical wheel of options that snaps to a row, carries on after a fling and ticks
// the system's selection haptic on every row it passes, as the iOS timer's wheels do. Reduce
// Motion drops the fling: the wheel stops on the nearest row at once. Screen readers adjust it
// one option at a time.
export const WheelPicker = ({
  options,
  value,
  onChange,
  label,
  caption,
  testID,
}: WheelPickerProps) => {
  const { t } = useTranslation();
  const { theme, rt } = useUnistyles();
  const isReduceMotion = useReduceMotion();
  const row = wheelRowHeight(theme.metrics.wheelRow, rt.fontScale);
  const last = Math.max(0, options.length - 1);
  const index = nearestIndex(options, value);
  const selected = options[index];

  // The wheel's place in rows: 0 is the first option; fractions while it moves.
  const position = useSharedValue(index);
  const start = useSharedValue(index);
  // A finger or the fling that follows it drives the wheel (haptics tick only then).
  const isTouched = useSharedValue(false);
  const wasActivated = useSharedValue(false);

  const commit = (target: number) => {
    const option = options[target];
    if (option && target !== index) onChange(option.value);
  };

  const settle = (target: number) => {
    'worklet';
    if (isReduceMotion) {
      position.set(target);
      isTouched.set(false);
      scheduleOnRN(commit, target);
      return;
    }
    position.set(
      withTiming(target, timing.slow, isFinished => {
        if (!isFinished) return;
        isTouched.set(false);
        scheduleOnRN(commit, target);
      }),
    );
  };

  const pan = usePanGesture({
    activeOffsetY: [-ACTIVE_OFFSET_PT, ACTIVE_OFFSET_PT],
    onBegin: () => {
      'worklet';
      cancelAnimation(position);
      isTouched.set(true);
      wasActivated.set(false);
    },
    onActivate: () => {
      'worklet';
      wasActivated.set(true);
      start.set(position.get());
    },
    onUpdate: event => {
      'worklet';
      const next = start.get() - event.translationY / row;
      const overshoot = next < 0 ? next : next > last ? next - last : 0;
      position.set(clamp(next, 0, last) + overshoot * RUBBER_BAND);
    },
    onDeactivate: event => {
      'worklet';
      const carried = isReduceMotion
        ? position.get()
        : position.get() - (event.velocityY / row) * MOMENTUM_SEC;
      settle(clamp(Math.round(carried), 0, last));
    },
    onFinalize: () => {
      'worklet';
      // A touch that stopped the wheel without dragging it still leaves it on a row.
      if (!wasActivated.get()) settle(clamp(Math.round(position.get()), 0, last));
    },
  });

  useAnimatedReaction(
    () => clamp(Math.round(position.get()), 0, last),
    (current, previous) => {
      if (previous !== null && current !== previous && isTouched.get()) {
        scheduleOnRN(feedback, 'selection');
      }
    },
  );

  // A value set from outside (a preset, a screen-reader step, a clamp by the caller) turns the
  // wheel to it, unless a finger holds the wheel.
  useEffect(() => {
    if (isTouched.get() || position.get() === index) return;
    position.set(withTiming(index, timing.normal));
  }, [index, isTouched, position]);

  const columnStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -position.get() * row }],
  }));

  const handleAccessibilityAction = (event: AccessibilityActionEvent) => {
    const next = options[event.nativeEvent.actionName === 'increment' ? index + 1 : index - 1];
    if (next) onChange(next.value);
  };

  return (
    <View style={styles.picker}>
      <GestureDetector gesture={pan}>
        <View
          style={styles.frame}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ text: selected?.accessibilityLabel ?? selected?.label }}
          accessibilityActions={[
            { name: 'increment', label: t('common.a11y.increase') },
            { name: 'decrement', label: t('common.a11y.decrease') },
          ]}
          onAccessibilityAction={handleAccessibilityAction}
          testID={testID}
        >
          <View style={styles.band} />
          <Animated.View style={[styles.column, columnStyle]}>
            {options.map(option => (
              <Row key={option.value} label={option.label} />
            ))}
          </Animated.View>
          <View style={styles.veilTop} pointerEvents="none" />
          <View style={styles.veilBottom} pointerEvents="none" />
        </View>
      </GestureDetector>
      {caption && (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <StyledText variant="caption" secondary>
            {caption}
          </StyledText>
        </View>
      )}
    </View>
  );
};
