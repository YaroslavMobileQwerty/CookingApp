import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { clampServings } from '~/domain/recipe/scale';

import { persistOptions } from './persist';

// F1 · «×»: nothing is kept but the servings. The last servings chosen per recipe, used the next
// time the recipe is cooked.
interface PersistedServings {
  byRecipe: Record<string, number>;
}

interface ServingsState extends PersistedServings {
  setServings: (recipeId: string, servings: number) => void;
}

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedServings =>
  fromVersion === VERSION && persisted && typeof persisted === 'object'
    ? { byRecipe: {}, ...(persisted as Partial<PersistedServings>) }
    : { byRecipe: {} };

export const useServingsStore = create<ServingsState>()(
  persist(
    set => ({
      byRecipe: {},
      setServings: (recipeId, servings) =>
        set(state => ({ byRecipe: { ...state.byRecipe, [recipeId]: clampServings(servings) } })),
    }),
    persistOptions<ServingsState, PersistedServings>({
      name: 'servings',
      version: VERSION,
      migrate,
      partialize: ({ byRecipe }) => ({ byRecipe }),
    }),
  ),
);
