import type { ProcessGroup } from '~/domain/cooking/process';
import type { DishInk } from '~/shared/ui/styles/intent';

export interface OverviewStep {
  id: string;
  title: string;
  ink: DishInk;
  process: ProcessGroup;
  // «таймер 30 хв» for a step with a timer.
  timerTag?: string;
}

export interface StepsOverviewProps {
  steps: OverviewStep[];
}
