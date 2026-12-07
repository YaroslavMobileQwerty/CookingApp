import type { RefObject } from 'react';

import type { ViewfinderRef } from '~/shared/services/photo';

export interface CaptureStateProps {
  // Without the camera: the explanation, «Обрати з галереї» and «Відкрити налаштування».
  isDenied: boolean;
  // The screen is in front: the preview runs only then.
  isActive: boolean;
  // A picture is being taken: the shutter waits.
  isShooting: boolean;
  viewfinderRef: RefObject<ViewfinderRef | null>;
  onShutter: () => void;
  onGallery: () => void;
  onOpenSettings: () => void;
}
