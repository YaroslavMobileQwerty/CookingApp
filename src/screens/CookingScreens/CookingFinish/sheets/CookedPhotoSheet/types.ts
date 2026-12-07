import type { PhotoSource } from '~/shared/services/photo';

export interface CookedPhotoSheetProps {
  isOpen: boolean;
  // False until a photo is taken or picked: the sheet asks for the source first.
  hasPhoto: boolean;
  onPickSource: (source: PhotoSource) => void;
  onSubmit: (input: { caption: string; isPublic: boolean }) => void;
  onDismiss: () => void;
}
