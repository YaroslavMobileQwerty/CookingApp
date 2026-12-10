import type { ProcessType } from '~/domain/recipe/types';

// The step the timer is set for: its process and name go to the timer as they are.
export interface StepTimerTarget {
  stepId: string;
  title: string;
  process: ProcessType;
  // «Крок 5 · Каструля для локшини».
  caption: string;
  // The step's own duration, if it has one: the wheels start on it.
  durationSec?: number;
}

export interface StepTimerSheetProps {
  isOpen: boolean;
  target: StepTimerTarget | null;
  onPresetTap: (durationSec: number) => void;
  onStart: (durationSec: number) => void;
  onDismiss: () => void;
}
