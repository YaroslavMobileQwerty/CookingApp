import type { Recipe, Step } from '~/domain/recipe/types';

// A tiny recipe builder for domain tests: only what each test cares about is written.
export const step = (id: string, overrides: Partial<Step> = {}): Step => ({
  id,
  trackId: 't1',
  title: id,
  text: '',
  process: 'other',
  attention: 'active',
  dependsOn: [],
  ingredientIds: [],
  ...overrides,
});

export const timerStep = (id: string, durationSec: number, overrides: Partial<Step> = {}): Step =>
  step(id, {
    durationSec,
    timerLabel: id,
    attention: 'passive',
    process: 'boil',
    ...overrides,
  });

export const recipe = (id: string, steps: Step[], overrides: Partial<Recipe> = {}): Recipe => ({
  id,
  authorId: 'a',
  title: id,
  description: '',
  servings: 2,
  tags: [],
  visibility: 'public',
  locale: 'uk',
  source: { type: 'manual' },
  ingredients: [],
  tracks: [
    { id: 't1', kind: 'pot', label: 'pot' },
    { id: 't2', kind: 'pan', label: 'pan' },
  ],
  steps,
  ...overrides,
});
