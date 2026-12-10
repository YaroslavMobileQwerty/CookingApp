import type { EditorStep } from '~/domain/recipe/draft';

export interface EditorHeaderProps {
  step: EditorStep;
  // «×»: the screen opens the close sheet.
  onClose: () => void;
  // «Назад» to the previous editor step; on the first one only when E7 is underneath.
  onBack?: () => void;
}
