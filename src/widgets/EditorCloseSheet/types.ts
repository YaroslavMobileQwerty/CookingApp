export type EditorCloseChoice = 'save' | 'discard' | 'continue';

export interface EditorCloseSheetProps {
  isOpen: boolean;
  // «Зберегти чернетку й вийти», «Видалити чернетку» after its confirmation, or «Продовжити»
  // (also a swipe down or a scrim tap).
  onChoice: (choice: EditorCloseChoice) => void;
}
