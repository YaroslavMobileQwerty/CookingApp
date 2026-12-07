export type NotebookCloseChoice = 'save' | 'discard' | 'continue';

export interface NotebookCloseSheetProps {
  isOpen: boolean;
  onChoice: (choice: NotebookCloseChoice) => void;
}
