export interface CaptionSheetProps {
  isOpen: boolean;
  // The photo just taken or picked.
  photoUri: string | null;
  isPublishing: boolean;
  onPublish: (caption: string) => void;
  onDismiss: () => void;
}
