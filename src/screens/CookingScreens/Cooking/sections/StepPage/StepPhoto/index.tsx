import { useMemo } from 'react';
import { Image, View } from 'react-native';
import { GestureDetector, usePinchGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { isRemote } from '~/shared/services/recipeMedia';
import { timing } from '~/shared/ui/motion';

import styles from './styles';
import type { StepPhotoProps } from './types';

const MAX_ZOOM = 3;

// F2 · «Фото кроку»: two fingers zoom the photo in place; it springs back to its size as soon as
// the fingers let go. It never opens full screen, so the timers block stays in view.
export const StepPhoto = ({ uri, badge, accessibilityLabel, onError, testID }: StepPhotoProps) => {
  const scale = useSharedValue(1);
  // Cooking never waits for the network: on iOS a stored photo comes from the image cache or fails
  // at once (Android's image cache never asks the network for a copy it holds). A file on the
  // device is read as it is.
  const source = useMemo(
    () => (isRemote(uri) ? { uri, cache: 'only-if-cached' as const } : { uri }),
    [uri],
  );

  const pinch = usePinchGesture({
    onUpdate: event => {
      'worklet';
      scale.value = Math.min(MAX_ZOOM, Math.max(1, event.scale));
    },
    onFinalize: () => {
      'worklet';
      scale.value = withTiming(1, timing.fast);
    },
  });

  const zoomStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scale.value, [1, MAX_ZOOM], [0, 1]),
  }));

  return (
    <>
      <Animated.View style={[styles.scrim, scrimStyle]} pointerEvents="none" />
      <View style={styles.frame} testID={testID}>
        <GestureDetector gesture={pinch}>
          <Animated.View style={zoomStyle}>
            <Image
              source={source}
              style={styles.photo}
              accessible
              accessibilityRole="image"
              accessibilityLabel={accessibilityLabel}
              resizeMode="cover"
              onError={onError}
            />
          </Animated.View>
        </GestureDetector>
        <View style={styles.badge}>{badge}</View>
      </View>
    </>
  );
};
