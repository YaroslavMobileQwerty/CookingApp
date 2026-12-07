import type { StepView } from '~/domain/cooking/view';
import type { TimelineRow } from '~/widgets/RecipePlanTimeline/types';

export type PlanView = 'list' | 'timeline';

export interface CookingPlanSheetProps {
  isOpen: boolean;
  steps: StepView[];
  isMultiDish: boolean;
  // «Буде готово о 19:25».
  forecast: string;
  timelineRows: TimelineRow[];
  timelineTotalSec: number;
  view: PlanView;
  onViewChange: (view: PlanView) => void;
  onStepPress: (step: StepView) => void;
  onMarkDone: (step: StepView) => void;
  onSkip: (step: StepView) => void;
  onUndo: (step: StepView) => void;
  onDismiss: () => void;
}
