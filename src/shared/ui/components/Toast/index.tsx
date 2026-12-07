import { Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { usePressed } from '~/shared/hooks/usePressed';
import { StyledText } from '~/shared/ui/components/StyledText';
import { timing } from '~/shared/ui/motion';

import styles from './styles';
import type { ToastProps } from './types';

const entering = FadeInDown.duration(timing.normal.duration).reduceMotion(
  timing.normal.reduceMotion,
);
const exiting = FadeOutDown.duration(timing.normal.duration).reduceMotion(
  timing.normal.reduceMotion,
);

// The graphite bar itself. Where it sits on screen and how long it stays belong to its host.
export const Toast = ({ message, actionLabel, onAction, testID }: ToastProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();

  const variantStyles = styles.useVariants({ isPressed });

  return (
    <Animated.View entering={entering} exiting={exiting} testID={testID}>
      <View style={variantStyles.toast}>
        {/* The message alone is the alert, so the action stays a separate button. */}
        <View
          style={variantStyles.message}
          accessible
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          {/* Lifted like the action, so both sit on one baseline. */}
          <StyledText variant="bodySm" onInverse isLifted>
            {message}
          </StyledText>
        </View>
        {actionLabel && onAction && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            onPress={onAction}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            style={variantStyles.action}
          >
            <StyledText variant="buttonSm" accentOnInverse isLifted>
              {actionLabel}
            </StyledText>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
};
