export type EditorCloseChoice = 'save' | 'discard' | 'continue';

export interface EditorCloseSheetProps {
  isOpen: boolean;
  // Nothing entered yet (`isDraftBlank`): «Видалити чернетку» deletes without the confirmation.
  isBlank: boolean;
  // «Зберегти чернетку й вийти», «Видалити чернетку» (after its confirmation unless the draft is
  // blank), or `continue` for «×», a swipe down or a scrim tap.
  onChoice: (choice: EditorCloseChoice) => void;
}
