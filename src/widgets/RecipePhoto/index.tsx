import { type ReactNode, useMemo, useState } from 'react';
import { Image, View } from 'react-native';

import { useRecipeMediaUri } from '~/shared/hooks/useRecipeMediaUri';
import { isRemote } from '~/shared/services/recipeMedia';

import styles from './styles';
import type { RecipePhotoProps } from './types';

// A recipe's cover (cards, D1 «Шапка», H2): it fills the frame the caller draws. The photo comes
// from the device or its copy in the image cache, so a cover seen once shows offline; until it is
// there, and when it cannot be shown, `fallback` stands in its place.
export const RecipePhoto = ({
  path,
  fallback = null,
  accessibilityLabel,
  frameStyle,
  testID,
}: RecipePhotoProps) => {
  const uri = useRecipeMediaUri(path);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  // iOS shows the copy in the image cache even after its link expired, as Android always does.
  const source = useMemo(
    () => (uri ? (isRemote(uri) ? { uri, cache: 'force-cache' as const } : { uri }) : null),
    [uri],
  );

  const framed = (content: ReactNode) =>
    frameStyle ? <View style={frameStyle}>{content}</View> : content;

  if (!source || failedUri === source.uri) return fallback === null ? null : framed(fallback);

  return framed(
    <Image
      source={source}
      style={styles.image}
      resizeMode="cover"
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      accessibilityIgnoresInvertColors
      onError={() => setFailedUri(source.uri)}
      testID={testID}
    />,
  );
};
