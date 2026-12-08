import type { ReactNode } from 'react';

export interface MoodChoice {
  key: string;
  label: string;
  isSelected: boolean;
}

export interface MoodStepProps {
  positive: MoodChoice[];
  negative: MoodChoice[];
  onTogglePositive: (key: string) => void;
  onToggleNegative: (key: string) => void;
  children?: ReactNode;
}
