import type { ReactNode } from 'react';

export interface RecipePhotoProps {
  // The recipe's `coverPhoto`: a path in storage or a file on the device.
  path?: string;
  // What stands in the frame without a photo, or when it cannot be shown: the process icon on a
  // card, nothing on D1.
  fallback?: ReactNode;
  // A photo describes the recipe it belongs to; the caller passes the recipe's title.
  accessibilityLabel: string;
  testID?: string;
}
