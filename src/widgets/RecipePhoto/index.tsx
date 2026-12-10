import { Image, type ImageSource } from 'expo-image';
import { type ReactNode, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useUnistyles } from 'react-native-unistyles';

import { useRecipeMediaUri } from '~/shared/hooks/useRecipeMediaUri';
import { useNetworkStore } from '~/shared/store/network';

import styles from './styles';
import type { RecipePhotoProps } from './types';

// A recipe's cover (cards, D1 «Шапка», H2): it fills the frame the caller draws. The photo comes
// from the device or its copy in the image cache, so a cover seen once shows offline. While it
// loads the cover's blurhash stands in its place; with neither, and when the photo cannot be
// shown, `fallback` does.
export const RecipePhoto = ({
  path,
  isThumb = false,
  blurhash,
  fallback = null,
  accessibilityLabel,
  frameStyle,
  testID,
}: RecipePhotoProps) => {
  const { theme } = useUnistyles();
  const uri = useRecipeMediaUri(path, isThumb);
  const isOnline = useNetworkStore(state => state.isOnline);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const placeholder = useMemo<ImageSource | undefined>(
    () => (blurhash ? { blurhash } : undefined),
    [blurhash],
  );
  // Offline a photo not on the device will not come: the blurhash would stay a blur for good.
  const source = useMemo<ImageSource | null>(
    () => (uri ? { uri } : path && placeholder && isOnline ? placeholder : null),
    [uri, path, placeholder, isOnline],
  );

  const framed = (content: ReactNode) =>
    frameStyle ? <View style={frameStyle}>{content}</View> : content;

  if (!source || (uri && failedUri === uri)) return fallback === null ? null : framed(fallback);

  return framed(
    <Image
      source={source}
      placeholder={uri ? placeholder : undefined}
      placeholderContentFit="cover"
      contentFit="cover"
      cachePolicy="disk"
      transition={theme.durations.fast}
      style={styles.image}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      onError={() => setFailedUri(uri ?? null)}
      testID={testID}
    />,
  );
};
