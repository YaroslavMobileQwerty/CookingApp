import type { StepView } from '~/domain/cooking/view';

export interface StepPageProps {
  view: StepView;
  total: number;
  height: number;
  // «Крок 3 з 6 · сковорідка».
  counter: string;
  // Shown over the title when the session has several dishes.
  dishTitle?: string;
  ingredientLabels: string[];
  // «Виклав · 1 хв» or «Готово».
  actionLabel: string;
  // «ще йде: омлет · 02:10» over the button.
  waitingHint?: string;
  // «далі: …» under the button.
  nextHint?: string;
  // The icon is flying up into the timers block (F2 · «зліт іконки»).
  isFlying: boolean;
  // The step photo on the device; the big icon when absent (F2 · «Фото кроку»).
  photoUri?: string;
  onAction: () => void;
  onNext: () => void;
  onUndo: () => void;
  onPeek: () => void;
}
