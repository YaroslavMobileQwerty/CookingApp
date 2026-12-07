import type { ProcessType, Recipe } from '~/domain/recipe/types';

// The five process groups that have their own icon and alarm sound (F4, I5 · «Звуки за
// процесами»: каструля, сковорідка, духовка, чайник, інше).
export type ProcessGroup = 'pot' | 'pan' | 'oven' | 'kettle' | 'other';

export const PROCESS_GROUPS: readonly ProcessGroup[] = ['pot', 'pan', 'oven', 'kettle', 'other'];

const GROUP_OF: Record<ProcessType, ProcessGroup> = {
  boil: 'pot',
  simmer: 'pot',
  fry: 'pan',
  bake: 'oven',
  kettle: 'kettle',
  chop: 'other',
  mix: 'other',
  rest: 'other',
  chill: 'other',
  other: 'other',
};

export const processGroup = (process: ProcessType): ProcessGroup => GROUP_OF[process];

// H1, B1 · the process drawn on a recipe's thumbnail until recipes have covers: the longest timed
// step's, or the first step's.
export const mainProcess = (recipe: Recipe): ProcessGroup => {
  const longest = [...recipe.steps].sort((a, b) => (b.durationSec ?? 0) - (a.durationSec ?? 0))[0];
  return processGroup(longest?.process ?? 'other');
};
