import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { persistOptions } from './persist';

// D1 · «Рядок інгредієнта»: the «є вдома» marks on a recipe page. They last until the end of the
// day (D-recipe.md, «Припущення»): a mark from another day reads as unchecked and is dropped on
// the next change.
interface PersistedHomeChecks {
  // The local calendar day the marks belong to.
  day: string;
  byRecipe: Record<string, string[]>;
}

interface HomeChecksState extends PersistedHomeChecks {
  toggle: (recipeId: string, ingredientId: string, isChecked: boolean, now: number) => void;
}

const VERSION = 1;

export const dayKey = (now: number): string => {
  const date = new Date(now);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
};

const EMPTY: readonly string[] = [];

// The marks of one recipe for the day of `now`.
export const checkedToday = (
  state: PersistedHomeChecks,
  recipeId: string,
  now: number,
): readonly string[] => (state.day === dayKey(now) ? (state.byRecipe[recipeId] ?? EMPTY) : EMPTY);

const migrate = (persisted: unknown, fromVersion: number): PersistedHomeChecks =>
  fromVersion === VERSION && persisted && typeof persisted === 'object'
    ? { day: '', byRecipe: {}, ...(persisted as Partial<PersistedHomeChecks>) }
    : { day: '', byRecipe: {} };

export const useHomeChecksStore = create<HomeChecksState>()(
  persist(
    set => ({
      day: '',
      byRecipe: {},
      toggle: (recipeId, ingredientId, isChecked, now) =>
        set(state => {
          const today = dayKey(now);
          const byRecipe = state.day === today ? state.byRecipe : {};
          const current = (byRecipe[recipeId] ?? []).filter(id => id !== ingredientId);
          return {
            day: today,
            byRecipe: {
              ...byRecipe,
              [recipeId]: isChecked ? [...current, ingredientId] : current,
            },
          };
        }),
    }),
    persistOptions<HomeChecksState, PersistedHomeChecks>({
      name: 'homeChecks',
      version: VERSION,
      migrate,
      partialize: ({ day, byRecipe }) => ({ day, byRecipe }),
    }),
  ),
);
