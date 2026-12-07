import type { PhotoSource } from '~/shared/services/photo';

export interface PhotoPickSheetProps {
  isOpen: boolean;
  // There is a photo already: «Замінити / Видалити» first, «Замінити» leads to «Камера / Галерея».
  hasPhoto: boolean;
  onPick: (source: PhotoSource) => void;
  onRemove: () => void;
  onDismiss: () => void;
}
