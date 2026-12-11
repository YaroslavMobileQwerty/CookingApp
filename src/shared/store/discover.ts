import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import {
  clampDiscoverServings,
  DEFAULT_DISCOVER_SERVINGS,
  DEFAULT_PANTRY,
  DEFAULT_TIME_LIMIT,
  type DiscoverQuery,
  type DiscoverSort,
  NO_MOOD,
  type TimeLimit,
} from '~/domain/discover/match';
import type { DiscoverDishType, Mood, NegativeChip } from '~/domain/discover/moods';
import type { Difficulty, SearchCuisine } from '~/domain/search/filters';
import { toggleOption } from '~/domain/tastes/tastes';

import { persistOptions } from './persist';

// C3 · «Не знаю, що хочу» and C5. The choice stays while the app runs (C3: «вибір зберігається,
// поки застосунок запущений»); «Завжди є вдома» is kept between launches.

// The path C5 shows the results of: the photo hands its products to «Що є вдома».
export type DiscoverPath = 'products' | 'mood';

interface PersistedDiscover {
  pantry: string[];
}

interface DiscoverState extends PersistedDiscover {
  path: DiscoverPath;
  products: string[];
  dishTypes: DiscoverDishType[];
  moods: Mood[];
  cuisines: SearchCuisine[];
  difficulties: Difficulty[];
  // Null until «Чого хочеться» first opens in this run; then it starts from A3 «Смаки».
  negative: NegativeChip[] | null;
  timeLimitMin: TimeLimit;
  servings: number;
  sort: DiscoverSort;
  setPath: (path: DiscoverPath) => void;
  toggleProduct: (productId: string) => void;
  // C4 «Підібрати · N»: these products replace the ones ticked on «Що є вдома». Pantry products
  // count as present already and stay out of the choice.
  setProducts: (productIds: readonly string[]) => void;
  togglePantry: (productId: string) => void;
  toggleDishType: (dishType: DiscoverDishType) => void;
  toggleMood: (mood: Mood) => void;
  toggleCuisine: (cuisine: SearchCuisine) => void;
  toggleDifficulty: (difficulty: Difficulty) => void;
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
      path: 'products',
      products: [],
      dishTypes: [],
      moods: [],
      cuisines: [],
      difficulties: [],
      negative: null,
      timeLimitMin: DEFAULT_TIME_LIMIT,
      servings: DEFAULT_DISCOVER_SERVINGS,
      sort: 'match',
      setPath: path => set({ path }),
      toggleProduct: productId =>
        set(state => ({ products: toggleOption(state.products, productId) })),
      setProducts: productIds =>
        set(state => ({
          products: [...new Set(productIds)].filter(id => !state.pantry.includes(id)),
        })),
      // A product that joins the pantry is no longer a choice of this time.
      togglePantry: productId =>
        set(state => ({
          pantry: toggleOption(state.pantry, productId),
          products: state.products.filter(id => id !== productId),
        })),
      toggleDishType: dishType =>
        set(state => ({ dishTypes: toggleOption(state.dishTypes, dishType) })),
      toggleMood: mood => set(state => ({ moods: toggleOption(state.moods, mood) })),
      toggleCuisine: cuisine => set(state => ({ cuisines: toggleOption(state.cuisines, cuisine) })),
      toggleDifficulty: difficulty =>
        set(state => ({ difficulties: toggleOption(state.difficulties, difficulty) })),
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

type QueryState = Pick<
  DiscoverState,
  | 'path'
  | 'products'
  | 'pantry'
  | 'dishTypes'
  | 'moods'
  | 'cuisines'
  | 'difficulties'
  | 'negative'
  | 'timeLimitMin'
>;

// What C5 matches: one path, the other's choice left out. The A3 restrictions hold on both paths
// (C3, припущення); `fromTastes` stands in for them until «Чого хочеться» has opened.
export const discoverQuery = (
  state: QueryState,
  fromTastes: readonly NegativeChip[],
): DiscoverQuery => {
  const negative = state.negative ?? fromTastes;
  if (state.path === 'products') {
    return { products: state.products, pantry: state.pantry, negative, ...NO_MOOD };
  }
  return {
    products: [],
    pantry: state.pantry,
    dishTypes: state.dishTypes,
    moods: state.moods,
    cuisines: state.cuisines,
    difficulties: state.difficulties,
    negative,
    timeLimitMin: state.timeLimitMin,
  };
};
