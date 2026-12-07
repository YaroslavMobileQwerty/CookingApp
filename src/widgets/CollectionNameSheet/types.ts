export interface CollectionNameSheetProps {
  // `sheet_collection_create` or `sheet_collection_rename`.
  code: string;
  isOpen: boolean;
  title: string;
  submitLabel: string;
  // The name to start from: empty for a new collection, the current one for «Перейменувати».
  initialName: string;
  onSubmit: (name: string) => void;
  onDismiss: () => void;
}
