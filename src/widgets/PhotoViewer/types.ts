import type { ReactNode } from 'react';

export interface ViewerPhoto {
  id: string;
  // A stored photo in `community-media`, or a file still on the device.
  path?: string | null;
  uri?: string | null;
  // What a screen reader says for the photo («Фото від Оксани»).
  label: string;
}

export interface PhotoViewerProps {
  photos: readonly ViewerPhoto[];
  // The photo on screen; the viewer reports a swipe through `onIndexChange`.
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  closeLabel: string;
  // Under the photo on screen: D4 puts the author, the caption, the heart and «⋯» here.
  footer?: ReactNode;
  testID?: string;
}
