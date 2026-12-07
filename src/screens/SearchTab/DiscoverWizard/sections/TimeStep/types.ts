import type { TimeLimit } from '~/domain/discover/match';

export interface TimeStepProps {
  timeLimitMin: TimeLimit;
  onTimeLimit: (limit: TimeLimit) => void;
  servings: number;
  onServings: (servings: number) => void;
}
