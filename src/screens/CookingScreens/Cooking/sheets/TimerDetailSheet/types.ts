import type { TimerItem } from '~/widgets/TimerCard/types';

export interface TimerDetailSheetProps {
  isOpen: boolean;
  timer: TimerItem | null;
  stepText: string;
  ingredientLabels: string[];
  notes: string[];
  // With several dishes the dish is named in words.
  dishTitle?: string;
  onMinus: () => void;
  onPlus: () => void;
  onFinishEarly: () => void;
  onCancel: () => void;
  // Absent for a quick timer: it has no step.
  onGoToStep?: () => void;
  onAcknowledge: () => void;
  onExtend: () => void;
  onDismiss: () => void;
}
