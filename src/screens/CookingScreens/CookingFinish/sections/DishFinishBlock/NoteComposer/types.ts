export interface NoteComposerProps {
  recipeId: string;
  title: string;
  photoUri: string | undefined;
  rating: number | undefined;
  onSave: (text: string) => void;
  onCancel: () => void;
}
