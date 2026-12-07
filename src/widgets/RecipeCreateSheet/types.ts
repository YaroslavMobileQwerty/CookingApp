import type { DraftMethod, EditorStep } from '~/domain/recipe/draft';

export interface DraftSummary {
  id: string;
  title: string;
  step: EditorStep;
}

export interface RecipeCreateSheetProps {
  isOpen: boolean;
  // Newest first. «Продовжити чернетку» is shown only when there are some.
  drafts: DraftSummary[];
  onSelect: (method: DraftMethod) => void;
  onResume: (draftId: string) => void;
  onDismiss: () => void;
}
