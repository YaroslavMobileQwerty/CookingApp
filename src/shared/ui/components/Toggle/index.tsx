import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useUnistyles } from 'react-native-unistyles';

import { timing } from '~/shared/ui/motion';

import styles from './styles';
import type { ToggleProps } from './types';

export const Toggle = ({
  isOn,
  onToggle,
  accessibilityLabel,
  isDisabled = false,
  testID,
}: ToggleProps) => {
  const { theme } = useUnistyles();
  const { metrics, borderWidth, space } = theme;
  const travel = metrics.toggleWidth - metrics.toggleKnob - 2 * (borderWidth.regular + space.s2);

  const variantStyles = styles.useVariants({ isOn, isDisabled });

  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: withTiming(isOn ? travel : 0, timing.fast) }],
  }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: isOn, disabled: isDisabled }}
      disabled={isDisabled}
      hitSlop={theme.hitSlop.md}
      onPress={() => onToggle(!isOn)}
      style={variantStyles.track}
      testID={testID}
    >
      <Animated.View style={[variantStyles.knob, knobStyle]} />
    </Pressable>
  );
};
