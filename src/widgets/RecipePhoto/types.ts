import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export interface RecipePhotoProps {
  // The recipe's `coverPhoto`: a path in storage or a file on the device.
  path?: string;
  // A card or a list: the photo's small copy, which loads many times faster.
  isThumb?: boolean;
  // The cover's blurhash (`coverBlurhash`): painted at once while the photo loads.
  blurhash?: string;
  // What stands in the frame without a photo, or when it cannot be shown: the process icon on a
  // card, nothing on D1.
  fallback?: ReactNode;
  // A photo describes the recipe it belongs to; the caller passes the recipe's title.
  accessibilityLabel: string;
  // The frame, when the photo draws it itself: then with no photo and no `fallback` there is no
  // frame either (D1 «Шапка» of my own recipe).
  frameStyle?: StyleProp<ViewStyle>;
  testID?: string;
}
