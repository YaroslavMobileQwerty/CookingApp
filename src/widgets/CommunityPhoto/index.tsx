import { Image, Pressable, View } from 'react-native';

import { useMediaUrl } from '~/shared/api/queries/comments';
import { usePressed } from '~/shared/hooks/usePressed';

import styles from './styles';
import type { CommunityPhotoProps } from './types';

// A comment photo or a cooked-dish photo (D3, D4, D1 «Спільнота», B1 «Від друзів»). A stored
// photo comes through a signed link; a photo still being sent shows from the device. The frame
// stays empty until the link arrives.
export const CommunityPhoto = ({
  path,
  uri,
  size,
  isContained = false,
  onPress,
  accessibilityLabel,
  testID,
}: CommunityPhotoProps) => {
  const { isPressed, onPressIn, onPressOut } = usePressed();
  const url = useMediaUrl(uri ? null : path);
  const source = uri ?? url.data ?? null;
  const variantStyles = styles.useVariants({ isContained, isPressed });

  const image = source ? (
    <Image
      source={{ uri: source }}
      style={styles.image}
      resizeMode={isContained ? 'contain' : 'cover'}
      accessibilityIgnoresInvertColors
    />
  ) : null;

  if (!onPress) {
    return (
      <View style={styles.box(size)}>
        <View
          style={variantStyles.frame}
          accessible
          accessibilityRole="image"
          accessibilityLabel={accessibilityLabel}
          testID={testID}
        >
          {image}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.box(size)}>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={variantStyles.frame}
        testID={testID}
      >
        {image}
      </Pressable>
    </View>
  );
};
