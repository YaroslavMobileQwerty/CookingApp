import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import {
  clampDiscoverServings,
  DEFAULT_DISCOVER_SERVINGS,
  DEFAULT_PANTRY,
  DEFAULT_TIME_LIMIT,
  type DiscoverSort,
  type TimeLimit,
} from '~/domain/discover/match';
import type { NegativeChip, PositiveChip } from '~/domain/discover/moods';
import { toggleOption } from '~/domain/tastes/tastes';

import { persistOptions } from './persist';

// C3 · «Не знаю, що хочу» and C5. The choice stays while the app runs (C3: «вибір зберігається,
// поки застосунок запущений»); «Завжди є вдома» is kept between launches.

export type DiscoverStep = 1 | 2 | 3;

interface PersistedDiscover {
  pantry: string[];
}

interface DiscoverState extends PersistedDiscover {
  step: DiscoverStep;
  products: string[];
  // The moods and the «свій варіант» tags.
  positive: PositiveChip[];
  // Null until the wizard first opens in this run; then it starts from A3 «Смаки».
  negative: NegativeChip[] | null;
  timeLimitMin: TimeLimit;
  servings: number;
  sort: DiscoverSort;
  setStep: (step: DiscoverStep) => void;
  toggleProduct: (productId: string) => void;
  // C4 «Додати N продуктів»: back on step 1 with these products marked. Pantry products count as
  // present already and stay out of the choice.
  markProducts: (productIds: readonly string[]) => void;
  togglePantry: (productId: string) => void;
  togglePositive: (chip: PositiveChip) => void;
  toggleNegative: (chip: NegativeChip) => void;
  startNegative: (chips: NegativeChip[]) => void;
  setTimeLimit: (limit: TimeLimit) => void;
  setServings: (servings: number) => void;
  setSort: (sort: DiscoverSort) => void;
}

const VERSION = 1;

const migrate = (persisted: unknown, fromVersion: number): PersistedDiscover =>
  fromVersion === VERSION &&
  persisted &&
  typeof persisted === 'object' &&
  Array.isArray((persisted as PersistedDiscover).pantry)
    ? { pantry: (persisted as PersistedDiscover).pantry }
    : { pantry: [...DEFAULT_PANTRY] };

export const useDiscoverStore = create<DiscoverState>()(
  persist(
    set => ({
      pantry: [...DEFAULT_PANTRY],
      step: 1,
      products: [],
      positive: [],
      negative: null,
      timeLimitMin: DEFAULT_TIME_LIMIT,
      servings: DEFAULT_DISCOVER_SERVINGS,
      sort: 'match',
      setStep: step => set({ step }),
      toggleProduct: productId =>
        set(state => ({ products: toggleOption(state.products, productId) })),
      markProducts: productIds =>
        set(state => ({
          step: 1,
          products: [
            ...state.products,
            ...[...new Set(productIds)].filter(
              id => !state.products.includes(id) && !state.pantry.includes(id),
            ),
          ],
        })),
      // A product that joins the pantry is no longer a choice of this time.
      togglePantry: productId =>
        set(state => ({
          pantry: toggleOption(state.pantry, productId),
          products: state.products.filter(id => id !== productId),
        })),
      togglePositive: chip => set(state => ({ positive: toggleOption(state.positive, chip) })),
      toggleNegative: chip =>
        set(state => ({ negative: toggleOption(state.negative ?? [], chip) })),
      startNegative: chips => set(state => (state.negative === null ? { negative: chips } : {})),
      setTimeLimit: timeLimitMin => set({ timeLimitMin }),
      setServings: servings => set({ servings: clampDiscoverServings(servings) }),
      setSort: sort => set({ sort }),
    }),
    persistOptions<DiscoverState, PersistedDiscover>({
      name: 'discover',
      version: VERSION,
      migrate,
      partialize: ({ pantry }) => ({ pantry }),
    }),
  ),
);
